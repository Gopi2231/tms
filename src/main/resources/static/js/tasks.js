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

        // Group by Training
        const grouped = tasks.reduce((acc, t) => {
            const trainingTitle = t.trainingTitle || 'Other Tasks';
            acc[trainingTitle] = acc[trainingTitle] || [];
            acc[trainingTitle].push(t);
            return acc;
        }, {});

        container.innerHTML = Object.entries(grouped).map(([title, projectTasks]) => `
            <div class="mb-8 fade-in">
                <h3 class="font-bold text-xl mb-4 pb-2 border-bottom flex items-center gap-2 text-main">
                    📚 ${title}
                    <span class="badge badge-gray text-xs ml-2" style="font-weight:normal">${projectTasks.length} Task${projectTasks.length !== 1 ? 's' : ''}</span>
                </h3>
                <div class="grid grid-2 gap-4">
                    ${projectTasks.map(t => renderTaskCard(t, submissions)).join('')}
                </div>
            </div>
        `).join('');

        // Attach Event Listeners
        document.querySelectorAll('.submit-btn').forEach(btn => {
            btn.onclick = () => openSubmitModal(btn.dataset.id);
        });

    } catch (e) {
        container.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function renderTaskCard(t, submissions) {
    const sub = submissions.find(s => s.taskId === t.id);
    const status = sub ? sub.status : 'PENDING';

    let badge = 'badge-gray';
    if (status === 'SUBMITTED') badge = 'badge-info';
    if (status === 'APPROVED') badge = 'badge-success';
    if (status === 'REJECTED') badge = 'badge-danger';

    return `
    <div class="card flex flex-col h-full hover:shadow-md transition-all">
        <div class="flex-between align-start mb-2">
            <h3 class="font-bold text-lg line-clamp-1" title="${t.title}">${t.title}</h3>
            <span class="badge ${badge}">${status}</span>
        </div>
        <p class="text-muted text-sm mb-4 flex-1 line-clamp-2">${t.description}</p>
        
        <div class="text-xs text-muted mb-4 p-2 bg-gray-50 rounded">
            <div class="flex-between mb-1">
                <span>📅 Deadline:</span>
                <span class="font-medium">${utils.formatDate(t.deadline)}</span>
            </div>
            <div class="flex-between mb-1">
                <span>💯 Max Score:</span>
                <span class="font-medium">${t.maxScore}</span>
            </div>
            ${sub ? `<div class="flex-between font-bold text-primary mt-2 border-top pt-1"><span>⭐ Your Score:</span> <span>${sub.score || 'Pending'}</span></div>` : ''}
        </div>

        <div class="mt-auto pt-3 border-top">
            ${!sub || status === 'REJECTED' ? `
                <button class="btn btn-primary btn-sm w-full submit-btn" data-id="${t.id}">
                    ${status === 'REJECTED' ? 'Resubmit Task' : 'Submit Task'}
                </button>
            ` : `
                <button class="btn btn-outline btn-sm w-full" disabled>
                    ${status === 'APPROVED' ? '✅ Completed' : '⏳ Submitted'}
                </button>
            `}
        </div>
    </div>
    `;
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

    // Inject Create Task Button
    const header = document.querySelector('.page-header');
    if (header && !document.getElementById('create-task-btn')) {
        const btn = document.createElement('button');
        btn.id = 'create-task-btn';
        btn.className = 'btn btn-primary';
        btn.textContent = '+ Create Task';
        btn.onclick = openCreateTaskModal;

        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.alignItems = 'center';
        header.appendChild(btn);
    }
    // Inject Tabs if not present
    if (!document.getElementById('admin-task-tabs')) {
        container.innerHTML = `
            <div class="tabs mb-4" id="admin-task-tabs">
                <button class="tab-btn active" onclick="switchAdminTab('pending')">Pending Reviews</button>
                <button class="tab-btn" onclick="switchAdminTab('all-subs')">Submission History</button>
                <button class="tab-btn" onclick="switchAdminTab('all-tasks')">All Created Tasks</button>
            </div>
            <div id="admin-tab-content"></div>
        `;
        window.switchAdminTab = switchAdminTab; // Global exposure
    }

    await switchAdminTab('pending');
}

async function switchAdminTab(tab) {
    // Update active tab UI
    document.querySelectorAll('#admin-task-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.onclick.toString().includes(tab)) btn.classList.add('active');
    });

    const content = document.getElementById('admin-tab-content');
    content.innerHTML = '<div class="spinner"></div>';

    try {
        if (tab === 'pending') {
            const res = await api.admin.tasks(); // Pending
            renderSubmissionsTable(content, res.data || [], true);
        } else if (tab === 'all-subs') {
            const res = await api.admin.getAllSubmissions();
            renderSubmissionsTable(content, res.data || [], false);
        } else if (tab === 'all-tasks') {
            const res = await api.admin.getAllTasks();
            renderAllTasksList(content, res.data || []);
        }
    } catch (e) {
        content.innerHTML = `<div class="toast error">${e.message}</div>`;
    }
}

function renderSubmissionsTable(container, submissions, isPending) {
    if (!submissions.length) {
        container.innerHTML = '<div class="card text-center text-muted p-5">No submissions found.</div>';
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
                    <th>Status</th>
                    <th>Score</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${submissions.map(s => `
                <tr>
                    <td><div class="font-medium">${s.taskTitle}</div></td>
                    <td>${s.userName}</td>
                    <td>${utils.formatDate(s.submittedAt)}</td>
                    <td><span class="badge ${getStatusBadge(s.status)}">${s.status}</span></td>
                    <td>${s.score !== null ? s.score : '-'}</td>
                    <td>
                        <button class="btn btn-primary btn-sm review-btn" data-json='${JSON.stringify(s).replace(/'/g, "&apos;")}'>
                            ${isPending ? 'Review' : 'View/Edit'}
                        </button>
                    </td>
                </tr>
                `).join('')}
            </tbody>
        </table>
    </div>`;

    container.querySelectorAll('.review-btn').forEach(btn => {
        btn.onclick = () => openReviewModal(JSON.parse(btn.dataset.json));
    });
}

function renderAllTasksList(container, tasks) {
    if (!tasks.length) {
        container.innerHTML = '<div class="text-center text-muted p-5">No tasks created yet.</div>';
        return;
    }

    // Group by Training
    const grouped = tasks.reduce((acc, t) => {
        const title = t.trainingTitle || 'Others';
        acc[title] = acc[title] || [];
        acc[title].push(t);
        return acc;
    }, {});

    container.innerHTML = Object.entries(grouped).map(([title, trainingTasks]) => `
        <div class="mb-6 fade-in">
            <h4 class="font-bold border-bottom pb-2 mb-3 text-main">📚 ${title}</h4>
            <div class="grid grid-3 gap-4">
                ${trainingTasks.map(t => `
                    <div class="card p-3">
                        <div class="font-bold mb-1">${t.title}</div>
                        <div class="text-xs text-muted mb-2">${t.description.substring(0, 50)}...</div>
                        <div class="flex-between text-xs mt-auto pt-2 border-top">
                            <span>📅 ${utils.formatDate(t.deadline)}</span>
                            <span>Points: ${t.maxScore}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function getStatusBadge(status) {
    if (status === 'SUBMITTED') return 'badge-info';
    if (status === 'APPROVED') return 'badge-success';
    if (status === 'REJECTED') return 'badge-danger';
    return 'badge-gray';
}

function handleReview(e) {
    e.preventDefault();
    const subId = document.getElementById('review-submission-id').value;
    const form = e.target;

    const data = {
        score: parseInt(form.score.value),
        status: form.status.value,
        feedback: form.feedback.value
    };

    try {
        api.admin.gradeSubmission(subId, data).then(() => {
            utils.showToast('Review submitted');
            closeAllModals();
            // Refresh current tab
            const activeTabBtn = document.querySelector('#admin-task-tabs .tab-btn.active');
            if (activeTabBtn) activeTabBtn.click();
        });
    } catch (err) {
        utils.showToast(err.message, 'error');
    }
}

/* ================= ADMIN ACTIONS ================= */

async function openCreateTaskModal() {
    const modal = document.getElementById('create-task-modal-overlay');
    const select = document.getElementById('create-task-training');

    // Load trainings
    try {
        const res = await api.admin.trainings();
        const trainings = res.data || [];
        select.innerHTML = '<option value="">Select Training...</option>' +
            trainings.map(t => `<option value="${t.id}">${t.title}</option>`).join('');

        if (modal) modal.style.display = 'flex';
    } catch (e) {
        utils.showToast(e.message, 'error');
    }
}

function closeCreateTaskModal() {
    const modal = document.getElementById('create-task-modal-overlay');
    if (modal) modal.style.display = 'none';
    const form = document.getElementById('create-task-form');
    if (form) form.reset();
}

function openReviewModal(sub) {
    document.getElementById('review-submission-id').value = sub.id;
    document.getElementById('review-task-info').textContent = `${sub.taskTitle} - Submitted by ${sub.userName}`;
    const link = document.getElementById('review-link');
    link.href = sub.fileUrl || '#';
    link.textContent = sub.fileUrl || 'No Link Provided';
    const maxScoreEl = document.getElementById('max-score');
    if (maxScoreEl) maxScoreEl.innerText = sub.maxScore || 100;

    document.getElementById('review-modal-overlay').style.display = 'flex';
}

function setupAdminListeners() {
    const reviewForm = document.getElementById('review-form');
    if (reviewForm) reviewForm.onsubmit = handleReview;

    // Create Task Events
    const createModal = document.getElementById('create-task-modal-overlay');
    if (createModal) {
        const closeBtn = document.getElementById('close-create-task-modal');
        if (closeBtn) closeBtn.onclick = closeCreateTaskModal;

        const cancelBtn = document.getElementById('cancel-create-task-btn');
        if (cancelBtn) cancelBtn.onclick = closeCreateTaskModal;

        const createForm = document.getElementById('create-task-form');
        if (createForm) {
            createForm.onsubmit = async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const data = Object.fromEntries(formData.entries());

                try {
                    await api.admin.createTask(data);
                    utils.showToast('Task created successfully');
                    closeCreateTaskModal();
                    if (window.switchAdminTab) window.switchAdminTab('all-tasks');
                } catch (err) {
                    utils.showToast(err.message, 'error');
                }
            };
        }
    }

    bindModalEvents();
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
