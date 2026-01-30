import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= AUTH & INIT ================= */

const user = auth.requireAuth();
if (user) {
    renderLayout('attendance');
    initNotifications();
    init();
}

async function init() {
    const isAdmin = auth.isAdmin();
    if (isAdmin) {
        setupAdminListeners();
        await loadAdminTrainings();
    } else {
        await loadUserAttendance();
    }
}

/* ================= USER LOGIC ================= */

// Replaces the simple table with a Training Selection -> Daily Grid flow
async function loadUserAttendance() {
    const container = document.getElementById('attendance-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        // 1. Fetch Assigned Trainings
        const res = await api.user.trainings();
        const trainings = res.data || [];

        if (!trainings.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">You are not assigned to any trainings yet.</div>';
            return;
        }

        // 2. Render Training Selection (Cards)
        container.innerHTML = `
            <div id="selection-view" class="fade-in">
                <h3 class="font-bold text-xl mb-4">Select Training to Mark Attendance</h3>
                <div class="grid grid-3">
                    ${trainings.map(t => `
                        <div class="card hover:shadow-lg transition-all cursor-pointer training-card" 
                             data-id="${t.id}" data-start="${t.startDate}" data-end="${t.endDate}" data-title="${t.title}">
                            <div class="flex-between mb-2">
                                <span class="badge ${t.status === 'COMPLETED' ? 'badge-success' : 'badge-primary'}">${t.status}</span>
                                <span class="text-xs text-muted">📅 ${utils.formatDate(t.startDate)}</span>
                            </div>
                            <h4 class="font-bold text-lg">${t.title}</h4>
                            <p class="text-sm text-muted mt-2">Click to view schedule & mark attendance</p>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div id="schedule-view" class="hidden fade-in"></div>
        `;

        // Attach Click Handlers
        container.querySelectorAll('.training-card').forEach(card => {
            card.onclick = () => loadDailySchedule(
                card.dataset.id,
                card.dataset.title,
                card.dataset.start,
                card.dataset.end
            );
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

async function loadDailySchedule(trainingId, title, startStr, endStr) {
    const container = document.getElementById('attendance-content');
    const selectionView = document.getElementById('selection-view');
    const scheduleView = document.getElementById('schedule-view');

    selectionView.classList.add('hidden');
    scheduleView.classList.remove('hidden');
    scheduleView.innerHTML = '<div class="spinner"></div>';

    try {
        // 1. Fetch User's Attendance History
        const res = await api.user.attendance();
        const allRecords = res.data || [];
        const trainingRecords = allRecords.filter(r => r.trainingTitle === title || r.trainingId === trainingId);

        const recordMap = new Map();
        trainingRecords.forEach(r => recordMap.set(r.date, r));

        // 2. Generate Date Range
        const startDate = new Date(startStr);
        const endDate = new Date(endStr);

        // Use Local Date String for robust comparison
        const today = new Date();
        const toLocalYMD = (date) => {
            const offset = date.getTimezoneOffset();
            const local = new Date(date.getTime() - (offset * 60 * 1000));
            return local.toISOString().split('T')[0];
        };

        const todayStr = toLocalYMD(today);

        let html = `
            <div class="mb-4 flex items-center gap-4">
                <button class="btn btn-outline btn-sm" id="back-to-select">← Back</button>
                <h3 class="font-bold text-xl">${title} - Attendance Schedule</h3>
            </div>
            <div class="grid grid-4 gap-4">
        `;

        // Loop through dates
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0]; // Usage of API date (usually YYYY-MM-DD)
            // Fix: ensure we compare apples to apples. 
            // If startStr is "2026-01-14", new Date("2026-01-14") is UTC.
            // We should treat everything as simple YYYY-MM-DD strings.

            const record = recordMap.get(dateStr);
            const displayDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
            // Display date using UTC to avoid shift

            let content = '';
            let cardClass = 'bg-white';

            // String Comparison
            const isToday = dateStr === todayStr;
            const isPast = dateStr < todayStr;

            if (record) {
                // Already Marked
                cardClass = record.status === 'PRESENT' ? 'bg-success-light border-success' : 'bg-red-50 border-danger';
                content = `
                    <div class="text-center">
                        <div class="font-bold text-lg mb-1">${record.status}</div>
                        <div class="text-xs text-muted">Marked on ${utils.formatDate(record.markedAt || record.date)}</div>
                    </div>
                `;
            } else if (isToday) {
                // Today - Actionable
                cardClass = 'border-primary ring-2 ring-primary ring-opacity-50';
                content = `
                    <button class="btn btn-primary w-full mark-btn" data-date="${dateStr}" data-id="${trainingId}">
                        ✋ Mark Present
                    </button>
                    <div class="text-xs text-center text-primary mt-1 font-bold">Today</div>
                `;
            } else if (isPast) {
                // Past - Missed
                cardClass = 'bg-gray-50';
                content = `<div class="text-center text-muted italic">No Record</div>`;
            } else {
                // Future
                content = `<div class="text-center text-muted text-sm">Upcoming</div>`;
            }

            html += `
                <div class="card p-4 border ${cardClass} flex flex-col justify-between" style="min-height: 120px;">
                    <div class="font-bold text-gray-700 mb-2 border-bottom pb-2">${displayDate}</div>
                    <div class="flex-center flex-1">${content}</div>
                </div>
            `;
        }

        html += '</div>';
        scheduleView.innerHTML = html;

        // Attach Handlers
        document.getElementById('back-to-select').onclick = () => {
            scheduleView.classList.add('hidden');
            selectionView.classList.remove('hidden');
            // Force display style update in case class hidden isn't working
            scheduleView.style.display = 'none';
            selectionView.style.display = 'block';
        };

        // Ensure we show the schedule and hide selection
        scheduleView.style.display = 'block';
        selectionView.style.display = 'none';

        scheduleView.querySelectorAll('.mark-btn').forEach(btn => {
            btn.onclick = async () => {
                if (!confirm('Mark yourself as PRESENT for today?')) return;
                const tid = btn.dataset.id;
                try {
                    btn.disabled = true;
                    btn.textContent = 'Marking...';
                    await api.user.markAttendance(tid);
                    utils.showToast('Attendance Marked Successfully! 🎉');
                    // Refresh view
                    loadDailySchedule(trainingId, title, startStr, endStr);
                } catch (err) {
                    utils.showToast(err.message, 'error');
                    btn.disabled = false;
                    btn.textContent = '✋ Mark Present';
                }
            };
        });

    } catch (e) {
        scheduleView.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function getStatusBadge(status) {
    if (status === 'PRESENT') return 'badge-success';
    if (status === 'ABSENT') return 'badge-danger';
    if (status === 'LATE') return 'badge-warning';
    return 'badge-gray';
}

/* ================= ADMIN LOGIC ================= */

/* ================= ADMIN LOGIC ================= */

async function loadAdminTrainings() {
    // RENAME to loadAdminDateAttendance internally
    const container = document.getElementById('attendance-content');
    container.innerHTML = '<div class="spinner"></div>';

    // 1. Setup Dashboard UI
    const today = new Date();
    const toLocalYMD = (date) => {
        const offset = date.getTimezoneOffset();
        const local = new Date(date.getTime() - (offset * 60 * 1000));
        return local.toISOString().split('T')[0];
    };
    const todayStr = toLocalYMD(today);

    container.innerHTML = `
        <div class="dashboard-header mb-6">
            <div class="flex-between align-center">
                <h2 class="font-bold text-xl">Daily Attendance Overview</h2>
                <div class="flex gap-2">
                    <input type="date" id="admin-date-filter" class="form-input" value="${todayStr}">
                    <select id="admin-training-filter" class="form-input" style="width: 200px;">
                        <option value="">All Trainings</option>
                    </select>
                </div>
            </div>
            
            <div class="grid grid-3 gap-4 mt-4">
                <div class="card p-4 border-l-4 border-primary bg-white shadow-sm">
                    <div class="text-sm text-muted uppercase font-bold">Total Assigned</div>
                    <div class="text-3xl font-bold text-primary mt-1" id="stat-total">0</div>
                </div>
                <div class="card p-4 border-l-4 border-success bg-white shadow-sm">
                    <div class="text-sm text-muted uppercase font-bold">Present Today</div>
                    <div class="text-3xl font-bold text-success mt-1" id="stat-present">0</div>
                </div>
                <div class="card p-4 border-l-4 border-danger bg-white shadow-sm">
                    <div class="text-sm text-muted uppercase font-bold">Absent / Not Marked</div>
                    <div class="text-3xl font-bold text-danger mt-1" id="stat-absent">0</div>
                </div>
            </div>
        </div>

        <div id="attendance-list-container" class="fade-in">
            <div class="spinner"></div>
        </div>
    `;

    // 2. Fetch Data
    try {
        const trainingsRes = await api.admin.trainings();
        // Removed api.admin.attendance(null) as strict endpoint requires ID. 
        // We will fetch per-training in loadData logic.

        const trainings = trainingsRes.data || [];

        // Populate Dropdown
        const trainingSelect = document.getElementById('admin-training-filter');
        trainings.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id;
            opt.textContent = t.title;
            trainingSelect.appendChild(opt);
        });

        // 3. Load Logic
        const loadData = async () => {
            const dateFilter = document.getElementById('admin-date-filter').value;
            const trainingIdFilter = document.getElementById('admin-training-filter').value;
            const listContainer = document.getElementById('attendance-list-container');

            listContainer.innerHTML = '<div class="spinner"></div>';

            try {
                // If API doesn't support global fetch, we must iterate.
                // Optimally: Backend should have /admin/attendance?date=...
                // For now, client-side aggregation if needed.

                let allRecords = [];
                if (trainingIdFilter) {
                    const res = await api.admin.attendance(trainingIdFilter);
                    allRecords = res.data || [];
                } else {
                    // Fetch for all active trainings (parallel) - this might be heavy but necessary if no global endpoint
                    // Let's optimize: Filter trainings that are active on selected date.
                    const activeTrainings = trainings.filter(t => {
                        return t.startDate <= dateFilter && t.endDate >= dateFilter;
                    });

                    const promises = activeTrainings.map(t => api.admin.attendance(t.id).then(r => r.data || []));
                    const results = await Promise.all(promises);
                    allRecords = results.flat();
                }

                // Filter by Date
                const dateRecords = allRecords.filter(r => r.date === dateFilter);

                // Calculate Stats
                // We need TOTAL assigned users to know "Absent". 
                // Records only show Present/Late/Excused/Explicit Absent. 
                // Implied Absent (no record) is harder without a full user list per training.
                // For simplified "Today's View", we show the records we have + maybe a count.

                // If we want "Total Absent", we need: Sum(Assignees) - Records.
                // Let's do a rough calc based on Assignees of selected trainings.

                let totalAssigned = 0;
                let presentCount = 0;

                const relevantTrainings = trainingIdFilter
                    ? trainings.filter(t => t.id === trainingIdFilter)
                    : trainings.filter(t => t.startDate <= dateFilter && t.endDate >= dateFilter);

                // Set of all assignee IDs involved
                const assigneeSet = new Set();
                relevantTrainings.forEach(t => {
                    if (t.assignees) t.assignees.forEach(u => assigneeSet.add(u.id || u)); // Assignees might be objects
                });
                totalAssigned = assigneeSet.size;

                presentCount = dateRecords.filter(r => r.status === 'PRESENT').length;

                // Update Stats
                document.getElementById('stat-total').textContent = totalAssigned;
                document.getElementById('stat-present').textContent = presentCount;
                document.getElementById('stat-absent').textContent = totalAssigned - presentCount; // Rough estimate involving implied absent

                // Render Table
                if (dateRecords.length === 0) {
                    listContainer.innerHTML = `<div class="card text-center text-muted p-5">No attendance records found for ${dateFilter}</div>`;
                } else {
                    listContainer.innerHTML = `
                        <div class="table-container fade-in">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Training</th>
                                        <th>Status</th>
                                        <th>Marked At</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${dateRecords.map(r => `
                                        <tr>
                                            <td class="font-bold">${r.userName || 'Unknown'}</td>
                                            <td>${r.trainingTitle || 'N/A'}</td>
                                            <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                                            <td class="text-sm text-muted">${r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : '-'}</td>
                                            <td>
                                                <button class="btn btn-sm btn-outline edit-btn" data-id="${r.id}" title="Edit Status">✏️</button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;

                    // Attach Edit Events
                    const buttons = listContainer.querySelectorAll('.edit-btn');
                    buttons.forEach(btn => {
                        const record = dateRecords.find(r => r.id == btn.dataset.id);
                        btn.onclick = () => openEditModal(record);
                    });
                }

            } catch (err) {
                console.error(err);
                listContainer.innerHTML = `<div class="toast error">Failed to load data: ${err.message}</div>`;
            }
        };

        // Attach Filter Listeners
        document.getElementById('admin-date-filter').onchange = loadData;
        document.getElementById('admin-training-filter').onchange = loadData;

        // Initial Load
        await loadData();

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function loadTrainingRecords(trainingId) {
    // Legacy function support or safe removal 
}

function setupAdminListeners() {
    document.getElementById('edit-form').onsubmit = handleUpdate;
    document.getElementById('close-edit-modal').onclick = closeModal;
    document.getElementById('cancel-edit-btn').onclick = closeModal;
}

function openEditModal(record) {
    document.getElementById('edit-id').value = record.id;
    document.getElementById('edit-user').value = record.userName;
    document.getElementById('edit-date').value = utils.formatDate(record.date);
    document.getElementById('edit-form').status.value = record.status;
    document.getElementById('edit-modal-overlay').style.display = 'flex';
}

function closeModal() {
    document.getElementById('edit-modal-overlay').style.display = 'none';
}

async function handleUpdate(e) {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const status = e.target.status.value;

    try {
        await api.admin.updateAttendance(id, { status });
        utils.showToast('Attendance updated');
        closeModal();
    } catch (err) {
        utils.showToast(err.message, 'error');
    }
}
