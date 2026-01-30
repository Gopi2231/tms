import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= INIT ================= */
const user = auth.requireAuth();

if (user && user.role === 'ROLE_ADMIN') {
    renderLayout('reports');
    initNotifications();
    init();
} else {
    // Redirect non-admins or handle
    window.location.href = 'dashboard.html';
}

// Global State
let allUsers = [];
let allTrainings = [];
let allAttendance = []; // Cache if possible, or fetch on demand
let allSubmissions = [];

async function init() {
    setupTabs();
    await loadInitialData();
}

/* ================= DATA LOADING ================= */

async function loadInitialData() {
    try {
        const [usersRes, trainingsRes, submissionsRes] = await Promise.all([
            api.admin.users(),
            api.admin.trainings(),
            api.admin.getAllSubmissions()
        ]);

        allUsers = usersRes.data || [];
        allTrainings = trainingsRes.data || [];
        allSubmissions = submissionsRes.data || [];

        populateDropdowns();

    } catch (e) {
        console.error(e);
        utils.showToast('Failed to load initial data', 'error');
    }
}

function populateDropdowns() {
    const userSelect = document.getElementById('user-report-select');
    const trainingSelect = document.getElementById('training-report-select');

    // Users
    allUsers.filter(u => u.role !== 'ROLE_ADMIN').forEach(u => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.textContent = `${u.fullName} (${u.email})`;
        userSelect.appendChild(opt);
    });

    // Trainings
    allTrainings.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.title;
        trainingSelect.appendChild(opt);
    });

    // Listeners
    userSelect.onchange = (e) => loadUserReport(e.target.value);
    trainingSelect.onchange = (e) => loadTrainingReport(e.target.value);
}

/* ================= USER REPORT LOGIC ================= */

async function loadUserReport(userId) {
    const content = document.getElementById('user-report-content');
    if (!userId) {
        content.style.display = 'none';
        return;
    }

    content.style.display = 'block';

    // 1. Filter Data
    const userSubmissions = allSubmissions.filter(s => s.studentId === userId);

    // 2. Fetch Attendance for this user specific? 
    // Or we fetch ALL attendance? 
    // Optimization: We fetch attendance for trainings this user is assigned to.

    // Find assigned trainings
    const assignedTrainings = allTrainings.filter(t => t.assignees.some(u => (u.id || u) === userId));

    let userAttendance = [];
    try {
        // Parallel fetch attendance for relevant trainings
        const promises = assignedTrainings.map(t => api.admin.attendance(t.id).then(r => r.data || []));
        const results = await Promise.all(promises);
        const allRelevantAttendance = results.flat();

        // Filter for specific user (API response usually has userId or userName, relying on one) generally userName or id
        // Let's match by userName if ID not available, or assume implementation returns user details
        // Note: The attendance DTO has `userName` and likely `userId`.
        userAttendance = allRelevantAttendance.filter(r => r.userId === userId || r.userName === (allUsers.find(u => u.id === userId)?.fullName));

    } catch (e) {
        console.error("Error fetching attendance details", e);
    }

    // 3. Calculate Stats

    // Attendance Rate
    // Formula: (Present Days / Total Active Training Days So Far) * 100
    let totalPossibleDays = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    assignedTrainings.forEach(t => {
        const start = new Date(t.startDate);
        const end = new Date(t.endDate);
        // Effective End is min(Today, EndDate)
        const effectiveEnd = end < today ? end : today;

        if (effectiveEnd >= start) {
            const diffTime = Math.abs(effectiveEnd - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            totalPossibleDays += diffDays;
        }
    });

    const presentCount = userAttendance.filter(r => r.status === 'PRESENT').length;
    const absentCount = totalPossibleDays - presentCount; // Rough calc
    const attendanceRate = totalPossibleDays > 0 ? Math.round((presentCount / totalPossibleDays) * 100) : 0;

    // Task Stats
    const gradedSubmissions = userSubmissions.filter(s => s.status === 'GRADED');
    const avgScore = gradedSubmissions.length
        ? Math.round(gradedSubmissions.reduce((sum, s) => sum + s.score, 0) / gradedSubmissions.length)
        : 0;

    // Update UI
    document.getElementById('user-attendance-rate').textContent = `${attendanceRate}%`;
    document.getElementById('user-attendance-detail').textContent = `Present: ${presentCount} | Est. Absent: ${absentCount > 0 ? absentCount : 0}`;

    document.getElementById('user-tasks-completed').textContent = userSubmissions.length;
    // Count total tasks in assigned trainings
    const totalTasks = assignedTrainings.reduce((sum, t) => sum + (t.tasks ? t.tasks.length : 0), 0);
    document.getElementById('user-tasks-total').textContent = `Out of ${totalTasks} assigned`;

    document.getElementById('user-avg-score').textContent = avgScore;

    // Render Lists
    renderRecentAttendance(userAttendance);
    renderTaskSubmissions(userSubmissions);
}

function renderRecentAttendance(records) {
    const container = document.getElementById('user-recent-attendance');
    const sorted = records.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5); // Last 5

    if (!sorted.length) {
        container.innerHTML = '<div class="p-4 text-center text-muted italic">No attendance records yet</div>';
        return;
    }

    container.innerHTML = sorted.map(r => `
        <div class="flex-between p-3 border-bottom">
            <div>
                <div class="font-bold text-sm">${utils.formatDate(r.date)}</div>
                <div class="text-xs text-muted">${r.trainingTitle}</div>
            </div>
            <span class="badge ${getStatusBadge(r.status)}">${r.status}</span>
        </div>
    `).join('');
}

function renderTaskSubmissions(submissions) {
    const container = document.getElementById('user-task-submissions');

    if (!submissions.length) {
        container.innerHTML = '<div class="p-4 text-center text-muted italic">No submissions yet</div>';
        return;
    }

    container.innerHTML = submissions.map(s => `
        <div class="flex-between p-3 border-bottom">
            <div>
                <div class="font-bold text-sm text-main truncate w-40">${s.taskTitle}</div>
                <div class="text-xs text-muted">Submitted ${utils.formatDate(s.submittedAt)}</div>
            </div>
            <div class="text-right">
                <span class="badge ${s.status === 'GRADED' ? 'badge-success' : 'badge-warning'}">${s.status}</span>
                ${s.score !== null ? `<div class="font-bold text-sm mt-1">${s.score} / ${s.maxScore || 100}</div>` : ''}
            </div>
        </div>
    `).join('');
}


/* ================= TRAINING REPORT LOGIC ================= */

async function loadTrainingReport(trainingId) {
    const content = document.getElementById('training-report-content');
    if (!trainingId) {
        content.style.display = 'none';
        return;
    }

    content.style.display = 'block';

    const training = allTrainings.find(t => t.id === trainingId);
    if (!training) return;

    // Update Header Stats
    document.getElementById('training-participant-count').textContent = training.assignees ? training.assignees.length : 0;
    document.getElementById('training-start-date').textContent = utils.formatDate(training.startDate);

    const statusBadge = `<span class="badge ${training.status === 'COMPLETED' ? 'badge-success' : 'badge-primary'}">${training.status}</span>`;
    document.getElementById('training-status').innerHTML = statusBadge;

    // Fetch Participants Table Data
    const participants = training.assignees || [];
    const tbody = document.querySelector('#training-participants-table tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center"><div class="spinner"></div></td></tr>';

    try {
        // Fetch Attendance for this training
        const attRes = await api.admin.attendance(training.id);
        const attRecords = attRes.data || [];

        // Fetch Submissions (already have global, filter by training logic might be hard if submission ignores trainingId)
        // Submissions usually have taskId, Tasks belong to Training.
        const trainingTaskIds = new Set((training.tasks || []).map(t => t.id));
        const trainingSubmissions = allSubmissions.filter(s => trainingTaskIds.has(s.taskId));

        let rows = '';
        participants.forEach(u => {
            const userAtt = attRecords.filter(r => r.userId === u.id || r.userName === u.fullName);
            const userSubs = trainingSubmissions.filter(s => s.studentId === u.id);

            const present = userAtt.filter(r => r.status === 'PRESENT').length;
            // Simplified rate for just this training
            // We need training duration
            const today = new Date();
            const start = new Date(training.startDate);
            const end = new Date(training.endDate);
            const effectiveEnd = end < today ? end : today;
            let possible = 0;
            if (effectiveEnd >= start) {
                possible = Math.ceil(Math.abs(effectiveEnd - start) / (1000 * 60 * 60 * 24)) + 1;
            }
            const rate = possible > 0 ? Math.round((present / possible) * 100) : 0;

            const graded = userSubs.filter(s => s.status === 'GRADED');
            const avg = graded.length ? Math.round(graded.reduce((a, b) => a + b.score, 0) / graded.length) : '-';

            rows += `
                <tr>
                    <td>
                        <div class="font-bold">${u.fullName}</div>
                        <div class="text-xs text-muted">${u.email}</div>
                    </td>
                    <td>
                        <div class="flex items-center gap-2">
                             <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700" style="width: 60px">
                                 <div class="bg-blue-600 h-2.5 rounded-full" style="width: ${rate}%"></div>
                             </div>
                             <span class="text-sm font-medium">${rate}%</span>
                        </div>
                    </td>
                    <td>${userSubs.length} / ${training.tasks ? training.tasks.length : 0}</td>
                    <td>${avg}</td>
                </tr>
             `;
        });

        tbody.innerHTML = rows || '<tr><td colspan="4" class="text-center text-muted">No participants</td></tr>';

    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="4" class="text-danger text-center">Failed to load details</td></tr>';
    }
}

/* ================= UTILS ================= */

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        };
    });
}

function getStatusBadge(status) {
    if (status === 'PRESENT') return 'badge-success';
    if (status === 'ABSENT') return 'badge-danger';
    return 'badge-gray';
}
