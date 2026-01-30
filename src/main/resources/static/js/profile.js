import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

const user = auth.requireAuth();
if (user) {
    renderLayout('profile');
    initNotifications();
    init();
}

async function init() {
    const info = document.getElementById('profile-info');
    // We can use auth.getUser() or fetch fresh
    info.innerHTML = `
        <p><strong>Name:</strong> ${user.fullName}</p>
        <p class="mt-4"><strong>Email:</strong> ${user.email}</p>
        <p class="mt-4"><strong>Role:</strong> ${user.role}</p>
    `;

    document.getElementById('password-form').onsubmit = async (e) => {
        e.preventDefault();
        const current = document.getElementById('current-pass').value;
        const newPass = document.getElementById('new-pass').value;

        try {
            await api.auth.changePassword({ currentPassword: current, newPassword: newPass });
            utils.showToast('Password updated successfully');
            e.target.reset();
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    };
}
