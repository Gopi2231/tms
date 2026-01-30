import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= INIT ================= */

const user = auth.requireAuth();
if (!auth.isAdmin()) {
    window.location.href = 'dashboard.html';
} else {
    renderLayout('users');
    initNotifications();
    setupModal();
    setupEditModal();
    setupViewModal();
    init();
}

async function init() {
    const tbody = document.getElementById('table-body');
    const loading = '<tr><td colspan="5" class="text-center">Loading...</td></tr>';
    tbody.innerHTML = loading;

    try {
        const res = await api.admin.users();
        const users = res.data || [];

        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No users found</td></tr>';
            return;
        }

        tbody.innerHTML = users.map(u => `
            <tr>
                <td class="font-bold">${u.fullName}</td>
                <td class="text-muted text-sm">${u.email}</td>
                <td><span class="badge ${u.role === 'ROLE_ADMIN' ? 'badge-primary' : 'badge-gray'}">${u.role.replace('ROLE_', '')}</span></td>
                <td><span class="badge ${u.active ? 'badge-success' : 'badge-danger'}">${u.active ? 'Active' : 'Inactive'}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="viewUser('${u.id}')" title="View Details">👁️ View</button>
                    <button class="btn btn-sm btn-primary" onclick="editUser('${u.id}')" title="Edit User">✏️ Edit</button>
                    <button class="btn btn-sm btn-outline" onclick="toggleUser('${u.id}')" title="Toggle Status">
                        ${u.active ? 'Deactivate' : 'Activate'}
                    </button>
                </td>
            </tr>
        `).join('');

        // Global handlers for inline buttons
        window.toggleUser = async (id) => {
            if (!confirm('Are you sure you want to change this user status?')) return;
            try {
                await api.admin.toggleUser(id);
                utils.showToast('User status updated');
                init();
            } catch (e) { utils.showToast(e.message, 'error'); }
        };

        window.viewUser = async (id) => {
            const user = users.find(u => u.id === id);
            if (!user) return;
            openViewModal(user);
        };

        window.editUser = async (id) => {
            const user = users.find(u => u.id === id);
            if (!user) return;
            openEditModal(user);
        };

    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-danger text-center">${e.message}</td></tr>`;
        utils.showToast(e.message, 'error');
    }
}

function setupModal() {
    const overlay = document.getElementById('modal-overlay');

    // Open
    document.getElementById('add-user-btn').onclick = () => {
        overlay.style.display = 'flex';
        document.getElementById('user-form').reset();
    };

    // Close
    const close = () => overlay.style.display = 'none';
    document.getElementById('close-modal').onclick = close;
    document.getElementById('cancel-btn').onclick = close;

    // Submit
    document.getElementById('user-form').onsubmit = async (e) => {
        e.preventDefault();
        const form = e.target;
        const data = {
            fullName: form.fullName.value,
            email: form.email.value,
            role: form.role.value,
            phone: form.phone.value || null,
            department: form.department.value || null,
            password: 'password123' // Default
        };

        try {
            await api.admin.createUser(data);
            utils.showToast('User created (Password: password123)');
            close();
            init();
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    };
}

function openViewModal(user) {
    const overlay = document.getElementById('view-modal-overlay');
    if (!overlay) return;

    document.getElementById('view-user-name').textContent = user.fullName;
    document.getElementById('view-user-email').textContent = user.email;
    document.getElementById('view-user-role').textContent = user.role.replace('ROLE_', '');
    document.getElementById('view-user-phone').textContent = user.phone || 'N/A';
    document.getElementById('view-user-dept').textContent = user.department || 'N/A';
    document.getElementById('view-user-status').textContent = user.active ? 'Active' : 'Inactive';
    document.getElementById('view-user-status').className = `badge ${user.active ? 'badge-success' : 'badge-danger'}`;

    overlay.style.display = 'flex';
}

function openEditModal(user) {
    const overlay = document.getElementById('edit-modal-overlay');
    if (!overlay) return;

    const form = document.getElementById('edit-user-form');
    document.getElementById('edit-user-id').value = user.id;
    form.fullName.value = user.fullName;
    form.email.value = user.email;
    form.phone.value = user.phone || '';
    form.department.value = user.department || '';

    overlay.style.display = 'flex';
}

function setupEditModal() {
    const overlay = document.getElementById('edit-modal-overlay');
    if (!overlay) return;

    document.getElementById('close-edit-modal').onclick = () => overlay.style.display = 'none';
    document.getElementById('cancel-edit-btn').onclick = () => overlay.style.display = 'none';

    document.getElementById('edit-user-form').onsubmit = async (e) => {
        e.preventDefault();
        const userId = document.getElementById('edit-user-id').value;
        const form = e.target;

        const data = {
            fullName: form.fullName.value,
            phone: form.phone.value,
            department: form.department.value
        };

        try {
            await api.admin.updateUser(userId, data);
            utils.showToast('User updated successfully');
            overlay.style.display = 'none';
            init();
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    };
}

function setupViewModal() {
    const overlay = document.getElementById('view-modal-overlay');
    if (!overlay) return;
    document.getElementById('close-view-modal').onclick = () => overlay.style.display = 'none';
}
