import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= AUTH & INIT ================= */

const user = auth.requireAuth();
if (user) {
    renderLayout('tasks');
    initNotifications();
    init();
}

async function init() {
    const isAdmin = auth.isAdmin();

    if (isAdmin) {
        setupAdminListeners();
        await loadAdminTasks();
    } else {
        setupUserListeners();
        await loadUserTasks();
    }
}

/* ================= USER LOGIC ================= */

async function loadUserTasks() {
    const container = document.getElementById('tasks-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const [tasksRes, subsRes] = await Promise.all([
            api.user.tasks(),
            api.user.getMySubmissions()
        ]);

        const tasks = tasksRes.data || [];
        const submissions = subsRes.data || [];

        if (!tasks.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">You have no assigned tasks.</div>';
            return;
        }

        container.innerHTML = `<div class="grid grid-2">${tasks.map(t => {
            const sub = submissions.find(s => s.taskId === t.id);
            const status = sub ? sub.status : 'PENDING';

            let badge = 'badge-gray';
            if (status === 'SUBMITTED') badge = 'badge-info';
            if (status === 'APPROVED') badge = 'badge-success';
            if (status === 'REJECTED') badge = 'badge-danger';

            return `
            <div class="card flex flex-col h-full">
                <div class="flex-between align-start mb-2">
                    <h3 class="font-bold text-lg">${t.title}</h3>
                    <span class="badge ${badge}">${status}</span>
                </div>
                <p class="text-muted text-sm mb-4 flex-1">${t.description}</p>
                
                <div class="text-xs text-muted mb-4">
                    <div>📅 Deadline: ${utils.formatDate(t.deadline)}</div>
                    <div>💯 Max Score: ${t.maxScore}</div>
                    ${sub ? `<div>⭐ Your Score: ${sub.score || '-'}</div>` : ''}
                </div>

                <div class="mt-auto pt-3 border-top">
                    ${!sub || status === 'REJECTED' ? `
                        <button class="btn btn-primary btn-sm w-full submit-btn" data-id="${t.id}">
                            ${status === 'REJECTED' ? 'Resubmit Task' : 'Submit Task'}
                        </button>
                    ` : `
                        <button class="btn btn-outline btn-sm w-full" disabled>Submitted</button>
                    `}
                </div>
            </div>
            `;
        }).join('')}</div>`;

        document.querySelectorAll('.submit-btn').forEach(btn => {
            btn.onclick = () => openSubmitModal(btn.dataset.id);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function setupUserListeners() {
    document.getElementById('submit-form').onsubmit = handleSubmission;
    bindModalEvents();
}

function openSubmitModal(taskId) {
    document.getElementById('submit-task-id').value = taskId;
    document.getElementById('submit-modal-overlay').style.display = 'flex';
}

async function handleSubmission(e) {
    e.preventDefault();
    const taskId = document.getElementById('submit-task-id').value;
    const form = e.target;

    const data = {
        fileUrl: form.submissionUrl.value,
        content: form.comments.value
    };

    try {
        await api.user.submitTask(taskId, data);
        utils.showToast('Task submitted successfully');
        closeAllModals();
        loadUserTasks();
    } catch (err) {
        utils.showToast(err.message, 'error');
    }
}

/* ================= ADMIN LOGIC ================= */

async function loadAdminTasks() {
    const container = document.getElementById('tasks-content');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = await api.admin.tasks(); // Pending submissions
        const submissions = res.data || [];

        if (!submissions.length) {
            container.innerHTML = '<div class="card text-center text-muted p-5">No pending submissions to review.</div>';
            return;
        }

        container.innerHTML = `
        <div class="table-container fade-in">
            <table class="table">
                <thead>
                    <tr>
                        <th width="30%">Task</th>
                        <th>User</th>
                        <th>Submitted At</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${submissions.map(s => `
                    <tr>
                        <td>
                            <div class="font-medium">${s.taskTitle}</div>
                        </td>
                        <td>${s.userName}</td>
                        <td>${utils.formatDate(s.submittedAt)}</td>
                        <td>
                            <button class="btn btn-primary btn-sm review-btn">Review</button>
                        </td>
                    </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>`;

        const buttons = container.querySelectorAll('.review-btn');
        submissions.forEach((s, index) => {
            buttons[index].onclick = () => openReviewModal(s);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function setupAdminListeners() {
    document.getElementById('review-form').onsubmit = handleReview;
    bindModalEvents();
}

function openReviewModal(sub) {
    document.getElementById('review-submission-id').value = sub.id;
    document.getElementById('review-task-info').textContent = `${sub.taskTitle} - Submitted by ${sub.userName}`;

    const link = document.getElementById('review-link');
    link.href = sub.fileUrl;
    link.textContent = sub.fileUrl || 'No Link Provided';

    document.getElementById('max-score').innerText = sub.maxScore || 100;

    document.getElementById('review-modal-overlay').style.display = 'flex';
}

async function handleReview(e) {
    e.preventDefault();
    const subId = document.getElementById('review-submission-id').value;
    const form = e.target;

    const data = {
        score: parseInt(form.score.value),
        status: form.status.value,
        feedback: form.feedback.value
    };

    try {
        await api.admin.reviewTask(subId, data);
        utils.showToast('Review submitted');
        closeAllModals();
        loadAdminTasks();
    } catch (err) {
        utils.showToast(err.message, 'error');
    }
}

/* ================= COMMON ================= */

function bindModalEvents() {
    document.querySelectorAll('.close-btn, #cancel-submit-btn, #cancel-review-btn').forEach(btn => {
        btn.onclick = closeAllModals;
    });
}

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(el => el.style.display = 'none');
    document.querySelectorAll('form').forEach(f => f.reset());
}
