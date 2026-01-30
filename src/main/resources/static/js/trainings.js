import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= AUTH & LAYOUT ================= */

const user = auth.requireAuth();
if (!user) throw new Error('Unauthorized');

const isAdmin = auth.isAdmin();

// Render Page Frame
renderLayout('trainings');
initNotifications();

// Global State
let allUsers = [];

/* ================= INIT ================= */

(async function init() {
    try {
        if (isAdmin) {
            setupAdminListeners();
            loadUsers();
        } else {
            // Hide Admin actions
            document.querySelectorAll('.admin-only').forEach(el => el.remove());
            const createBtn = document.getElementById('create-btn');
            if (createBtn) createBtn.style.display = 'none';
            setupViewListeners();
        }

        await loadTrainings();
    } catch (e) {
        console.error("Init Error", e);
        utils.showToast(e.message, 'error');
    }
})();

/* ================= DATA LOADING ================= */

async function loadUsers() {
    try {
        const res = await api.admin.users();
        allUsers = res.data || [];
    } catch (e) { console.error("Failed to load users", e); }
}

async function loadTrainings() {
    const container = document.getElementById('trainings-list');
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const res = isAdmin ? await api.admin.trainings() : await api.user.trainings();
        if (isAdmin) {
            renderAdminTable(res.data || []);
        } else {
            renderUserCards(res.data || []);
        }
    } catch (e) {
        container.innerHTML = `<div class="text-danger text-center p-4">Failed to load trainings: ${e.message}</div>`;
    }
}

/* ================= RENDERING ================= */

function renderAdminTable(trainings) {
    const container = document.getElementById('trainings-list');

    if (!trainings.length) {
        container.innerHTML = `<div class="card text-center text-muted p-5">No trainings found. Create one to get started!</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-container fade-in">
            <table class="table">
                <thead>
                    <tr>
                        <th width="30%">Title</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Status</th>
                        <th width="25%">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${trainings.map(t => {
        let badgeClass = 'badge-primary';
        if (t.status === 'COMPLETED') badgeClass = 'badge-success';
        if (t.status === 'IN_PROGRESS') badgeClass = 'badge-warning';
        if (t.status === 'CANCELLED') badgeClass = 'badge-danger';

        return `
                        <tr>
                            <td>
                                <div class="font-bold text-main">${t.title}</div>
                            </td>
                            <td>
                                <div class="text-sm">${utils.formatDate(t.startDate)}</div>
                            </td>
                            <td>
                                <div class="text-sm">${utils.formatDate(t.endDate)}</div>
                            </td>
                            <td><span class="badge ${badgeClass}">${t.status}</span></td>
                            <td>
                                <div class="actions-cell">
                                    <button class="btn btn-sm btn-outline view-btn" data-id="${t.id}" title="View Details">👁️ View</button>
                                    <button class="btn btn-sm btn-outline docs-btn" data-id="${t.id}" title="Manage Documents">📂 Docs</button>
                                    <button class="btn btn-sm btn-outline task-btn" data-id="${t.id}" title="Manage Tasks">📋 Tasks</button>
                                    <button class="btn btn-sm btn-primary edit-btn" data-id="${t.id}" title="Edit Training">✏️ Edit</button>
                                </div>
                            </td>
                        </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;

    // Attach Events
    const rows = container.querySelectorAll('tbody tr');
    trainings.forEach((t, i) => {
        const row = rows[i];
        row.querySelector('.view-btn').onclick = () => openAdminViewModal(t);
        row.querySelector('.edit-btn').onclick = () => openEditModal(t);
        row.querySelector('.docs-btn').onclick = () => openDocsManageModal(t);
        row.querySelector('.task-btn').onclick = () => openTasksManageModal(t);

    });
}

function renderUserCards(trainings) {
    // RENAME to renderUserTable internally or just swap logic
    const container = document.getElementById('trainings-list');

    // Switch grid class to generic or removed
    container.className = '';

    if (!trainings.length) {
        container.innerHTML = `<div class="card text-center text-muted p-5">No assigned trainings.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-container fade-in">
            <table class="table">
                <thead>
                    <tr>
                        <th width="30%">Title</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Status</th>
                        <th width="15%">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${trainings.map(t => {
        let badgeClass = 'badge-primary';
        if (t.status === 'COMPLETED') badgeClass = 'badge-success';
        if (t.status === 'IN_PROGRESS') badgeClass = 'badge-warning';
        if (t.status === 'CANCELLED') badgeClass = 'badge-danger';

        return `
                        <tr>
                            <td>
                                <div class="font-bold text-main">${t.title}</div>
                                <div class="text-xs text-muted">${t.description ? t.description.substring(0, 50) + '...' : ''}</div>
                            </td>
                            <td><div class="text-sm">${utils.formatDate(t.startDate)}</div></td>
                            <td><div class="text-sm">${utils.formatDate(t.endDate)}</div></td>
                            <td><span class="badge ${badgeClass}">${t.status}</span></td>
                            <td>
                                <button class="btn btn-sm btn-outline view-btn" data-id="${t.id}">👁️ View Details</button>
                            </td>
                        </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;

    // Attach Events
    const rows = container.querySelectorAll('tbody tr');
    trainings.forEach((t, i) => {
        const row = rows[i];
        row.querySelector('.view-btn').onclick = () => openViewModal(t);
    });
}

async function renderUserAssignmentUI(assignedUsers = []) {
    const listContainer = document.getElementById('current-assignees-container');
    const select = document.getElementById('user-multi-select-training');
    const countLabel = document.getElementById('assigned-count');

    if (!listContainer || !select) return;

    if (!allUsers || allUsers.length === 0) await loadUsers();

    // Determine currently assigned IDs
    let assignedIds = new Set(assignedUsers.map(u => typeof u === 'string' ? u : u.id));

    const render = () => {
        countLabel.textContent = `${assignedIds.size} users`;

        // Render List
        if (assignedIds.size === 0) {
            listContainer.innerHTML = '<span class="text-sm text-muted italic p-1">No users assigned</span>';
        } else {
            listContainer.innerHTML = '';
            assignedIds.forEach(id => {
                const user = allUsers.find(u => u.id === id);
                if (!user) return;

                const chip = document.createElement('div');
                chip.className = 'badge badge-primary flex items-center gap-1 pr-1';
                chip.style.cssText = 'padding-right: 4px;';
                chip.innerHTML = `<span>${user.fullName}</span><button type="button" class="ml-1 hover:text-red-200 font-bold" style="line-height:1">&times;</button>`;
                chip.querySelector('button').onclick = () => {
                    assignedIds.delete(id);
                    render();
                };
                listContainer.appendChild(chip);
            });
        }

        // Update Dropdown (Show only unassigned + non-admin)
        const unassigned = allUsers.filter(u => !assignedIds.has(u.id) && u.active && u.role !== 'ROLE_ADMIN');
        select.innerHTML = unassigned.map(u => `<option value="${u.id}">${u.fullName}</option>`).join('');
    };

    select.onchange = () => {
        Array.from(select.selectedOptions).forEach(opt => assignedIds.add(opt.value));
        render();
    };

    render();

    // Attach to DOM for submit handler
    listContainer.assignedIdsSet = assignedIds;
}

/* ================= MODALS & FORMS ================= */

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(el => el.style.display = 'none');
    document.querySelectorAll('form').forEach(f => f.reset());
}

function setupAdminListeners() {
    const createBtn = document.getElementById('create-btn');
    if (createBtn) {
        createBtn.style.display = 'inline-flex';
        createBtn.onclick = openCreateModal;
    }

    document.querySelectorAll('.close-btn, #cancel-btn, #cancel-material-btn, #cancel-task-btn')
        .forEach(btn => btn.onclick = closeAllModals);

    document.getElementById('create-form').onsubmit = handleTrainingSubmit;
    document.getElementById('task-form').onsubmit = handleTaskSubmit;
}

function setupViewListeners() {
    document.querySelectorAll('.close-btn, #close-view-btn').forEach(btn => btn.onclick = closeAllModals);
}

// --- Create/Edit Training ---

function openCreateModal() {
    closeAllModals();
    document.getElementById('modal-title').innerText = 'New Training';
    document.getElementById('training-id').value = '';
    renderUserAssignmentUI([]);
    document.getElementById('modal-overlay').style.display = 'flex';
}

function openEditModal(t) {
    closeAllModals();
    document.getElementById('modal-title').innerText = 'Edit Training';
    document.getElementById('training-id').value = t.id;

    const form = document.getElementById('create-form');
    form.title.value = t.title;
    form.description.value = t.description;
    form.startDate.value = t.startDate;
    form.endDate.value = t.endDate;
    form.status.value = t.status;

    const assignedUsers = t.assignees || [];
    renderUserAssignmentUI(assignedUsers);

    document.getElementById('modal-overlay').style.display = 'flex';
}

async function handleTrainingSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const id = document.getElementById('training-id').value;
    const container = document.getElementById('current-assignees-container');
    const assigneeIds = container && container.assignedIdsSet ? Array.from(container.assignedIdsSet) : [];

    const payload = {
        title: form.title.value,
        description: form.description.value,
        startDate: form.startDate.value,
        endDate: form.endDate.value,
        status: form.status.value,
        assigneeIds: assigneeIds
    };

    try {
        if (id) {
            await api.admin.updateTraining(id, payload);
            utils.showToast('Training updated successfully');
        } else {
            await api.admin.createTraining(payload);
            utils.showToast('Training created successfully');
        }
        closeAllModals();
        loadTrainings();
    } catch (e) { utils.showToast(e.message, 'error'); }
}

// --- Material (Batch Upload) ---

function openMaterialModal(t) {
    closeAllModals();
    document.getElementById('material-training-id').value = t.id;
    // Reset to one row
    document.getElementById('material-rows-container').innerHTML = '';
    addMaterialRow(); // Add initial row
    document.getElementById('material-modal-overlay').style.display = 'flex';
}

function addMaterialRow() {
    const container = document.getElementById('material-rows-container');
    const index = container.children.length + 1;
    const row = document.createElement('div');
    row.className = 'material-row border-bottom pb-4 mb-4 fade-in';
    row.innerHTML = `
        <h5 class="font-bold text-sm mb-2 text-muted">Document ${index}</h5>
        <div class="form-group">
            <input type="text" name="material_title" class="form-input mb-2" placeholder="Document Title" required>
            <input type="file" name="material_file" class="form-input mb-2" accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.avi" required>
            <select name="material_type" class="form-input">
                <option value="PDF">PDF</option>
                <option value="DOC">Word Document</option>
                <option value="VIDEO">Video</option>
                <option value="LINK">Link</option>
            </select>
        </div>
    `;
    container.appendChild(row);
}

async function handleMaterialSubmit(e) {
    e.preventDefault();
    const trainingId = document.getElementById('material-training-id').value;
    const btn = e.target.querySelector('button[type="submit"]');

    // Collect Data from all rows
    const rows = document.querySelectorAll('.material-row');
    const uploads = [];

    rows.forEach((row, i) => {
        const title = row.querySelector('input[name="material_title"]').value;
        const fileInput = row.querySelector('input[name="material_file"]');
        const file = fileInput.files[0];
        const fileType = row.querySelector('select[name="material_type"]').value;

        if (file) {
            uploads.push({ title, file, fileType });
        }
    });

    if (uploads.length === 0) {
        utils.showToast('Please select at least one file', 'error');
        return;
    }

    try {
        btn.disabled = true;
        btn.textContent = 'Uploading...';

        // Upload each file
        await Promise.all(uploads.map(u => api.admin.addMaterial(trainingId, u.title, u.file, u.fileType)));

        utils.showToast(`${uploads.length} Document(s) Uploaded Successfully!`);
        closeAllModals();
        loadTrainings();
    } catch (e) {
        utils.showToast(e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Upload All';
    }
}

// --- Task ---

function openTaskModal(t) {
    closeAllModals();
    document.getElementById('task-training-id').value = t.id;
    document.getElementById('task-modal-overlay').style.display = 'flex';
}

async function handleTaskSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const trainingId = document.getElementById('task-training-id').value;

    try {
        await api.admin.createTask({
            trainingId: trainingId,
            title: form.title.value,
            description: form.description.value,
            deadline: form.deadline.value,
            maxScore: parseInt(form.maxScore.value)
        });
        utils.showToast('Task created');
        closeAllModals();
        loadTrainings();
    } catch (e) { utils.showToast(e.message, 'error'); }
}

// --- View ---

async function openViewModal(t) {
    closeAllModals();
    const content = document.getElementById('view-modal-content');
    content.innerHTML = '<div class="spinner"></div>';
    document.getElementById('view-modal-overlay').style.display = 'flex';

    try {
        // Fetch Details + Materials
        const [trainingRes, materialsRes] = await Promise.all([
            api.user.training(t.id), // Ensure this uses a valid endpoint or reuse info
            api.user.getTrainingMaterials(t.id) // Assuming this is defined in api.js as `getTrainingMaterials`
        ]);

        // If api.user.training calls `getTrainingDetails`, `trainingRes.data` is the object.
        // Or if we already have `t`, we use `t` but we need materials.

        const training = trainingRes.data || t;
        const materials = materialsRes.data || [];

        content.innerHTML = `
            <div class="mb-6">
                <h3 class="font-bold text-xl mb-2">${training.title}</h3>
                <div class="flex gap-2 mb-4">
                    <span class="badge badge-primary">${training.status}</span>
                    <span class="text-sm text-muted self-center">${utils.formatDate(training.startDate)} to ${utils.formatDate(training.endDate)}</span>
                </div>
                <p class="text-main leading-relaxed">${training.description}</p>
            </div>
            
            <div class="mb-6">
                <h4 class="font-bold text-md mb-3 border-bottom pb-2">📂 Course Materials (${materials.length})</h4>
                ${materials.length ? `
                    <div class="grid grid-1 gap-2">
                        ${materials.map(m => `
                            <div class="flex-between p-3 bg-gray-50 rounded border hover:bg-white transition-all">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 rounded bg-primary-light text-primary flex-center font-bold text-xs">
                                        ${m.fileType || 'DOC'}
                                    </div>
                                    <div>
                                        <div class="font-medium text-sm">${m.title}</div>
                                        <div class="text-xs text-muted">Uploaded on ${utils.formatDate(m.createdAt)}</div>
                                    </div>
                                </div>
                                <a href="${m.fileUrl}" target="_blank" download class="btn btn-sm btn-outline text-primary border-primary">
                                    ⬇ Download
                                </a>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="text-muted text-sm italic">No materials uploaded yet.</div>'}
            </div>

            <div>
                 <h4 class="font-bold text-md mb-3 border-bottom pb-2">📋 Tasks (${training.tasks ? training.tasks.length : 'Check Tasks Tab'})</h4>
                 <div class="text-xs text-muted">Please visit the <strong>Tasks</strong> tab to view and submit assignments.</div>
            </div>
        `;

    } catch (e) {
        content.innerHTML = `<div class="text-danger">Failed to load details: ${e.message}</div>`;
    }
}

// --- Admin View (Comprehensive) ---

async function openAdminViewModal(t) {
    closeAllModals();
    const content = document.getElementById('admin-view-modal-content');
    if (!content) {
        return openViewModal(t);
    }

    content.innerHTML = '<div class="spinner"></div>';
    document.getElementById('admin-view-modal-overlay').style.display = 'flex';

    try {
        const [trainingRes, materialsRes] = await Promise.all([
            api.admin.training(t.id),
            api.admin.getTrainingMaterials(t.id)
        ]);

        const training = trainingRes.data || t;
        const materials = materialsRes.data || [];
        const tasks = training.tasks || [];
        const assignees = training.assignees || [];

        content.innerHTML = `
            <!-- Training Header -->
            <div class="mb-4">
                <h3 class="font-bold text-xl mb-2">${training.title}</h3>
                <div class="flex gap-2 mb-2">
                    <span class="badge badge-${training.status === 'COMPLETED' ? 'success' : training.status === 'IN_PROGRESS' ? 'warning' : 'primary'}">${training.status}</span>
                    <span class="text-sm text-muted">${utils.formatDate(training.startDate)} to ${utils.formatDate(training.endDate)}</span>
                </div>
                <p class="text-sm text-muted">${training.description || 'No description'}</p>
            </div>

            <!-- Tabs -->
            <div class="tabs-container">
                <div class="tabs-header">
                    <button class="tab-btn active" data-tab="info">ℹ️ Info</button>
                    <button class="tab-btn" data-tab="docs">📂 Docs (${materials.length})</button>
                    <button class="tab-btn" data-tab="tasks">📋 Tasks (${tasks.length})</button>
                    <button class="tab-btn" data-tab="participants">👥 Participants (${assignees.length})</button>
                </div>
                
                <div class="tabs-content">
                    <!-- Info Tab -->
                    <div class="tab-pane active" id="tab-info">
                        <div class="grid grid-2 gap-4">
                            <div>
                                <label class="font-bold text-sm">Start Date</label>
                                <div class="text-sm">${utils.formatDate(training.startDate)}</div>
                            </div>
                            <div>
                                <label class="font-bold text-sm">End Date</label>
                                <div class="text-sm">${utils.formatDate(training.endDate)}</div>
                            </div>
                            <div>
                                <label class="font-bold text-sm">Status</label>
                                <div><span class="badge badge-${training.status === 'COMPLETED' ? 'success' : training.status === 'IN_PROGRESS' ? 'warning' : 'primary'}">${training.status}</span></div>
                            </div>
                            <div>
                                <label class="font-bold text-sm">Trainer</label>
                                <div class="text-sm">${training.trainer ? training.trainer.fullName : 'Self-paced'}</div>
                            </div>
                        </div>
                        <div class="mt-4">
                            <label class="font-bold text-sm">Description</label>
                            <p class="text-sm mt-1">${training.description || 'No description provided'}</p>
                        </div>
                    </div>

                    <!-- Docs Tab -->
                    <div class="tab-pane" id="tab-docs">
                        ${materials.length ? `
                            <div class="grid grid-1 gap-2">
                                ${materials.map(m => `
                                    <div class="flex-between p-3 bg-gray-50 rounded border">
                                        <div class="flex items-center gap-3">
                                            <div class="w-8 h-8 rounded bg-primary-light text-primary flex-center font-bold text-xs">${m.fileType || 'DOC'}</div>
                                            <div>
                                                <div class="font-medium text-sm">${m.title}</div>
                                                <div class="text-xs text-muted">Uploaded ${utils.formatDate(m.createdAt)}</div>
                                            </div>
                                        </div>
                                        <a href="${m.fileUrl}" target="_blank" download class="btn btn-sm btn-outline">⬇ Download</a>
                                    </div>
                                `).join('')}
                            </div>
                        ` : '<div class="text-center text-muted p-4">No materials uploaded yet</div>'}
                    </div>

                    <!-- Tasks Tab -->
                    <div class="tab-pane" id="tab-tasks">
                        ${tasks.length ? `
                            <div class="grid grid-1 gap-2">
                                ${tasks.map(task => `
                                    <div class="p-3 bg-gray-50 rounded border">
                                        <div class="flex-between mb-2">
                                            <div class="font-medium">${task.title}</div>
                                            <span class="badge ${task.status === 'ACTIVE' ? 'badge-success' : 'badge-gray'}">${task.status}</span>
                                        </div>
                                        <div class="text-sm text-muted mb-1">${task.description || 'No description'}</div>
                                        <div class="text-xs text-muted">Deadline: ${utils.formatDate(task.deadline)} | Max Score: ${task.maxScore}</div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : '<div class="text-center text-muted p-4">No tasks created yet</div>'}
                    </div>

                    <!-- Participants Tab -->
                    <div class="tab-pane" id="tab-participants">
                        ${assignees.length ? `
                            <div class="grid grid-2 gap-3">
                                ${assignees.map(u => `
                                    <div class="p-3 bg-gray-50 rounded border flex items-center gap-3">
                                        <div class="w-10 h-10 rounded-full bg-primary text-white flex-center font-bold">${u.fullName.charAt(0)}</div>
                                        <div class="flex-1">
                                            <div class="font-medium">${u.fullName}</div>
                                            <div class="text-xs text-muted">${u.email}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : '<div class="text-center text-muted p-4">No participants assigned</div>'}
                    </div>
                </div>
            </div>
        `;

        // Setup tab switching
        content.querySelectorAll('.tab-btn').forEach(btn => {
            btn.onclick = () => {
                const tabName = btn.dataset.tab;
                content.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                content.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                content.querySelector(`#tab-${tabName}`).classList.add('active');
            };
        });

    } catch (e) {
        content.innerHTML = `<div class="text-danger">Failed to load details: ${e.message}</div>`;
    }
}

// --- Docs Management Modal ---

async function openDocsManageModal(training) {
    closeAllModals();
    const content = document.getElementById('docs-manage-content');
    if (!content) return;

    content.innerHTML = '<div class="spinner"></div>';
    document.getElementById('docs-manage-modal-overlay').style.display = 'flex';
    document.getElementById('docs-manage-training-id').value = training.id;
    document.getElementById('docs-manage-training-title').textContent = training.title;

    try {
        const materialsRes = await api.admin.getTrainingMaterials(training.id);
        const materials = materialsRes.data || [];

        content.innerHTML = `
            <div class="mb-4">
                <button class="btn btn-primary w-full" onclick="showAddDocForm()">+ Add New Document</button>
            </div>
            <div id="add-doc-form" style="display:none;" class="mb-4 p-4 border rounded bg-gray-50">
                <h5 class="font-bold mb-3">Upload New Document</h5>
                <form id="quick-doc-form">
                    <div class="form-group">
                        <input type="text" name="title" class="form-input mb-2" placeholder="Document Title" required>
                        <input type="file" name="file" class="form-input mb-2" accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.avi" required>
                        <select name="fileType" class="form-input mb-2">
                            <option value="PDF">PDF</option>
                            <option value="DOC">Word Document</option>
                            <option value="VIDEO">Video</option>
                            <option value="LINK">Link</option>
                        </select>
                    </div>
                    <div class="flex gap-2">
                        <button type="button" class="btn btn-outline" onclick="hideAddDocForm()">Cancel</button>
                        <button type="submit" class="btn btn-primary">Upload</button>
                    </div>
                </form>
            </div>
            <div id="docs-list">
                ${materials.length ? `
                    <div class="grid grid-1 gap-2">
                        ${materials.map(m => `
                            <div class="flex-between p-3 bg-white rounded border">
                                <div class="flex items-center gap-3 flex-1">
                                    <div class="w-8 h-8 rounded bg-primary-light text-primary flex-center font-bold text-xs">${m.fileType || 'DOC'}</div>
                                    <div class="flex-1">
                                        <div class="font-medium text-sm">${m.title}</div>
                                        <div class="text-xs text-muted">Uploaded ${utils.formatDate(m.createdAt)}</div>
                                    </div>
                                </div>
                                <div class="flex gap-2">
                                    <a href="${m.fileUrl}" target="_blank" download class="btn btn-sm btn-outline">⬇ Download</a>
                                    <button class="btn btn-sm btn-danger delete-doc-btn" data-material-id="${m.id}" data-training-id="${training.id}">🗑️ Delete</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="text-center text-muted p-4">No documents uploaded yet. Click "Add New Document" to get started.</div>'}
            </div>
        `;

        // Setup quick doc form handler
        document.getElementById('quick-doc-form').onsubmit = async (e) => {
            e.preventDefault();
            const form = e.target;
            const trainingId = document.getElementById('docs-manage-training-id').value;
            const file = form.file.files[0];

            if (!file) {
                utils.showToast('Please select a file', 'error');
                return;
            }

            try {
                await api.admin.addMaterial(trainingId, form.title.value, file, form.fileType.value);
                utils.showToast('Document uploaded successfully');
                // Reload modal
                openDocsManageModal(training);
            } catch (err) {
                utils.showToast(err.message, 'error');
            }
        };

        // Setup delete button event listeners
        content.querySelectorAll('.delete-doc-btn').forEach(btn => {
            btn.onclick = async () => {
                const materialId = btn.dataset.materialId;
                const trainingId = btn.dataset.trainingId;

                if (!confirm('Are you sure you want to delete this document?')) return;

                try {
                    await api.admin.deleteMaterial(materialId);
                    utils.showToast('Document deleted successfully');
                    // Reload modal
                    const trainingRes = await api.admin.training(trainingId);
                    openDocsManageModal(trainingRes.data);
                } catch (e) {
                    utils.showToast(e.message, 'error');
                }
            };
        });

    } catch (e) {
        content.innerHTML = `<div class="text-danger">Failed to load documents: ${e.message}</div>`;
    }
}


function showAddDocForm() {
    document.getElementById('add-doc-form').style.display = 'block';
}

function hideAddDocForm() {
    document.getElementById('add-doc-form').style.display = 'none';
    document.getElementById('quick-doc-form').reset();
}

async function deleteMaterial(materialId) {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
        await api.admin.deleteMaterial(materialId);
        utils.showToast('Document deleted successfully');
        // Reload current modal
        const trainingId = document.getElementById('docs-manage-training-id').value;
        const trainingRes = await api.admin.training(trainingId);
        openDocsManageModal(trainingRes.data);
    } catch (e) {
        utils.showToast(e.message, 'error');
    }
}

// --- Tasks Management Modal ---

// --- Tasks Management Modal ---

async function openTasksManageModal(training) {
    closeAllModals();
    const content = document.getElementById('tasks-manage-content');
    if (!content) return;

    content.innerHTML = '<div class="spinner"></div>';
    document.getElementById('tasks-manage-modal-overlay').style.display = 'flex';
    document.getElementById('tasks-manage-training-id').value = training.id;
    document.getElementById('tasks-manage-training-title').textContent = training.title;

    try {
        const trainingRes = await api.admin.training(training.id);
        const tasks = trainingRes.data.tasks || [];

        content.innerHTML = `
            <div class="mb-4">
                <button id="btn-show-add-task" class="btn btn-primary w-full">+ Add New Task</button>
            </div>
            <div id="add-task-form" style="display:none;" class="mb-4 p-4 border rounded bg-gray-50">
                <h5 class="font-bold mb-3">Create New Task</h5>
                <form id="quick-task-form">
                    <div class="form-group">
                        <input type="text" name="title" class="form-input mb-2" placeholder="Task Title" required>
                        <textarea name="description" class="form-textarea mb-2" placeholder="Description" required></textarea>
                        <div class="grid grid-2 gap-2">
                            <input type="date" name="deadline" class="form-input" required>
                            <input type="number" name="maxScore" class="form-input" value="100" placeholder="Max Score" required>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <button type="button" id="btn-cancel-add-task" class="btn btn-outline">Cancel</button>
                        <button type="submit" class="btn btn-primary">Create Task</button>
                    </div>
                </form>
            </div>
            <div id="tasks-list">
                ${tasks.length ? `
                    <div class="grid grid-1 gap-2">
                        ${tasks.map(task => `
                            <div class="p-3 bg-white rounded border">
                                <div class="flex-between mb-2">
                                    <div class="font-medium">${task.title}</div>
                                    <div class="flex gap-2">
                                        <span class="badge ${task.status === 'ACTIVE' ? 'badge-success' : 'badge-gray'}">${task.status}</span>
                                        <button class="btn btn-sm btn-danger delete-task-btn" data-id="${task.id}">🗑️ Delete</button>
                                    </div>
                                </div>
                                <div class="text-sm text-muted mb-1">${task.description}</div>
                                <div class="text-xs text-muted">Deadline: ${utils.formatDate(task.deadline)} | Max Score: ${task.maxScore}</div>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="text-center text-muted p-4">No tasks created yet. Click "Add New Task" to get started.</div>'}
            </div>
        `;

        // Event Listeners for Form Toggle
        document.getElementById('btn-show-add-task').onclick = () => {
            document.getElementById('add-task-form').style.display = 'block';
        };
        document.getElementById('btn-cancel-add-task').onclick = () => {
            document.getElementById('add-task-form').style.display = 'none';
            document.getElementById('quick-task-form').reset();
        };

        // Event Listener for Create Task
        document.getElementById('quick-task-form').onsubmit = async (e) => {
            e.preventDefault();
            const form = e.target;
            const trainingId = document.getElementById('tasks-manage-training-id').value;

            try {
                await api.admin.createTask({
                    trainingId: trainingId,
                    title: form.title.value,
                    description: form.description.value,
                    deadline: form.deadline.value,
                    maxScore: parseInt(form.maxScore.value)
                });
                utils.showToast('Task created successfully');
                openTasksManageModal(training); // Reload
            } catch (err) {
                utils.showToast(err.message, 'error');
            }
        };

        // Event Listeners for Delete Buttons
        content.querySelectorAll('.delete-task-btn').forEach(btn => {
            btn.onclick = async () => {
                const taskId = btn.dataset.id;
                if (!confirm('Are you sure you want to delete this task?')) return;

                try {
                    await api.admin.deleteTask(taskId);
                    utils.showToast('Task deleted successfully');
                    // Reload
                    const tRes = await api.admin.training(training.id);
                    openTasksManageModal(tRes.data);
                } catch (e) {
                    utils.showToast(e.message, 'error');
                }
            };
        });

    } catch (e) {
        content.innerHTML = `<div class="text-danger">Failed to load tasks: ${e.message}</div>`;
    }
}



