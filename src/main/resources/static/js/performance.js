import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= AUTH & INIT ================= */

const user = auth.requireAuth();
if (user) {
    renderLayout('performance');
    initNotifications();
    init();
}

async function init() {
    const isAdmin = auth.isAdmin();
    if (isAdmin) {
        setupAdminListeners();
        await loadAdminTrainings();
    } else {
        await loadUserPerformance();
    }
}

/* ================= USER LOGIC ================= */

async function loadUserPerformance() {
    const container = document.getElementById('performance-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.user.performance();
        const data = res.data || [];

        if (!data.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">No performance records available yet.</div>';
            return;
        }

        container.innerHTML = `<div class="grid grid-2">${data.map(p => `
            <div class="card">
                <h3 class="font-bold text-lg mb-4">${p.trainingTitle}</h3>
                
                <div class="grid grid-2 gap-4 mb-4">
                    <div class="stat-card bg-gray-50 p-3 rounded">
                        <div class="text-2xl font-bold text-primary">${p.technicalScore || '-'}</div>
                        <div class="text-xs uppercase text-muted font-bold">Technical</div>
                    </div>
                    <div class="stat-card bg-gray-50 p-3 rounded">
                         <div class="text-2xl font-bold text-info">${p.softSkillScore || '-'}</div>
                        <div class="text-xs uppercase text-muted font-bold">Soft Skills</div>
                    </div>
                </div>
                
                ${p.remarks ? `<div class="text-sm p-3 bg-yellow-50 text-yellow-800 rounded border border-yellow-100">" ${p.remarks} "</div>` : ''}
                
                <div class="mt-4 text-xs text-muted">
                    Attendance: <strong>${p.attendance || 0}%</strong>
                </div>
            </div>
        `).join('')}</div>`;

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

/* ================= ADMIN LOGIC ================= */

async function loadAdminTrainings() {
    const container = document.getElementById('performance-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.admin.trainings();
        const trainings = res.data || [];

        container.innerHTML = `
            <h3 class="font-bold text-lg mb-4">Select Training to Grade</h3>
            <div class="grid grid-3 mb-6">${trainings.map(t => `
                <div class="card hover:shadow-lg transition-all cursor-pointer training-card" data-id="${t.id}">
                    <div class="flex-between">
                        <span class="font-bold">${t.title}</span>
                        <span class="text-sm text-muted">Assignees: ${t.assignees?.length || 0}</span>
                    </div>
                </div>
            `).join('')}</div>
            <div id="grading-container"></div>
        `;

        container.querySelectorAll('.training-card').forEach(card => {
            card.onclick = () => loadGradingTable(card.dataset.id);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

async function loadGradingTable(trainingId) {
    const container = document.getElementById('grading-container');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        // Fetch Training Details (for assignees) and Existing Grades
        const [trainingRes, reportRes] = await Promise.all([
            api.admin.training(trainingId),
            api.admin.getTrainingPerformanceReport(trainingId)
        ]);

        const training = trainingRes.data;
        const grades = reportRes.data || []; // List of PerformanceResponse
        const assignees = training.assignees || [];

        if (!assignees.length) {
            container.innerHTML = '<div class="card text-center text-muted">No users assigned to this training.</div>';
            return;
        }

        container.innerHTML = `
            <div class="table-container fade-in">
                <div class="p-4 border-bottom bg-gray-50 flex-between">
                    <span class="font-bold">Grading: ${training.title}</span>
                    <button class="btn btn-sm btn-outline close-grading-btn">Close</button>
                </div>
                <table class="table">
                    <thead><tr><th>User</th><th>Technical</th><th>Soft Skills</th><th>Action</th></tr></thead>
                    <tbody>${assignees.map(u => {
            const g = grades.find(g => g.userId === u.id);

            return `
                        <tr>
                            <td>${u.fullName}</td>
                            <td>${g?.technicalScore || '-'}</td>
                            <td>${g?.softSkillScore || '-'}</td>
                            <td>
                                <button class="btn btn-sm btn-primary grade-btn" 
                                    data-uid="${u.id}" 
                                    data-name="${u.fullName}"
                                    data-tech="${g?.technicalScore || ''}"
                                    data-soft="${g?.softSkillScore || ''}"
                                    data-remarks="${g?.remarks || ''}"
                                >Grade</button>
                            </td>
                        </tr>`;
        }).join('')}</tbody>
                </table>
            </div>
            <!-- Hidden field for context -->
            <input type="hidden" id="current-training-id" value="${trainingId}">
        `;

        container.querySelector('.close-grading-btn').onclick = () => container.innerHTML = '';
        container.querySelectorAll('.grade-btn').forEach(btn => {
            btn.onclick = () => openGradeModal(btn.dataset);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

/* ================= MODAL & SUBMIT ================= */

function setupAdminListeners() {
    document.getElementById('grade-form').onsubmit = handleGradeSubmit;
    document.querySelectorAll('.close-btn, #cancel-grade-btn').forEach(b => b.onclick = closeModal);
}

function openGradeModal(data) {
    const tid = document.getElementById('current-training-id').value;

    document.getElementById('grade-user-id').value = data.uid;
    document.getElementById('grade-training-id').value = tid;
    document.getElementById('grade-user-name').value = data.name;

    const form = document.getElementById('grade-form');
    form.technicalScore.value = data.tech;
    form.softSkillScore.value = data.soft;
    form.remarks.value = data.remarks;

    document.getElementById('grade-modal-overlay').style.display = 'flex';
}

function closeModal() {
    document.getElementById('grade-modal-overlay').style.display = 'none';
}

async function handleGradeSubmit(e) {
    e.preventDefault();
    const form = e.target;

    const uid = document.getElementById('grade-user-id').value;
    const tid = document.getElementById('grade-training-id').value;

    const data = {
        technicalScore: parseFloat(form.technicalScore.value),
        softSkillScore: parseFloat(form.softSkillScore.value),
        remarks: form.remarks.value
    };

    try {
        await api.admin.performance(uid, tid, data);
        utils.showToast('Grades saved');
        closeModal();
        loadGradingTable(tid); // Refresh table
    } catch (err) {
        utils.showToast(err.message, 'error');
    }
}
