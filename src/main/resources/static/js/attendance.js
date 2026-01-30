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

async function loadUserAttendance() {
    const container = document.getElementById('attendance-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.user.attendance();
        const records = res.data || [];

        if (!records.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">No attendance records found</div>';
            return;
        }

        container.innerHTML = `
            <div class="table-container fade-in">
                <table class="table">
                    <thead><tr><th>Date</th><th>Training</th><th>Status</th></tr></thead>
                    <tbody>${records.map(r => `
                        <tr>
                            <td>${utils.formatDate(r.date)}</td>
                            <td>${r.trainingTitle}</td>
                            <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                        </tr>
                    `).join('')}</tbody>
                </table>
            </div>
        `;
    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function getStatusBadge(status) {
    if (status === 'PRESENT') return 'badge-success';
    if (status === 'ABSENT') return 'badge-danger';
    if (status === 'LATE') return 'badge-warning';
    return 'badge-gray';
}

/* ================= ADMIN LOGIC ================= */

async function loadAdminTrainings() {
    const container = document.getElementById('attendance-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.admin.trainings();
        const trainings = res.data || [];

        container.innerHTML = `
            <div class="section-header">
                <h3 class="font-bold text-lg">Select Training</h3>
            </div>
            <div class="grid grid-3 mb-6">${trainings.map(t => `
                <div class="card hover:shadow-lg transition-all cursor-pointer training-card" data-id="${t.id}">
                    <div class="flex-between">
                        <span class="font-bold">${t.title}</span>
                        <span class="text-sm text-muted">👥 ${t.assignees?.length || 0}</span>
                    </div>
                </div>
            `).join('')}</div>
            <div id="records-container"></div>
        `;

        container.querySelectorAll('.training-card').forEach(card => {
            card.onclick = () => loadTrainingRecords(card.dataset.id);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

async function loadTrainingRecords(trainingId) {
    const container = document.getElementById('records-container');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.admin.attendance(trainingId);
        const records = res.data || [];

        if (!records.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">No attendance records found for this training. Users must check in first.</div>';
            return;
        }

        container.innerHTML = `
            <div class="table-container fade-in">
                <table class="table">
                    <thead><tr><th>User</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>${records.map(r => `
                        <tr>
                            <td>${r.userName || 'Unknown'}</td>
                            <td>${utils.formatDate(r.date)}</td>
                            <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                            <td>
                                <button class="btn btn-sm btn-outline edit-btn" data-id="${r.id}">Edit</button>
                            </td>
                        </tr>
                    `).join('')}</tbody>
                </table>
            </div>
        `;

        const buttons = container.querySelectorAll('.edit-btn');
        records.forEach((r, index) => {
            buttons[index].onclick = () => openEditModal(r);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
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
