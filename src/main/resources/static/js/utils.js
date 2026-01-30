/**
 * TMS Utils & Layout
 */
import { auth } from './auth.js';

export const utils = {
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    formatDate(dateStr) {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString();
    },

    getUrlParam(name) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(name);
    }
};

/**
 * Renders the Sidebar and Navbar
 * @param {string} title - Page Title
 */
export function renderLayout(activePage) {
    const user = auth.getUser();
    if (!user) return; // Should be handled by requireAuth

    // Navbar
    const navbar = document.getElementById('navbar');
    if (navbar) {
        navbar.innerHTML = `
            <div class="page-title">${activePage.charAt(0).toUpperCase() + activePage.slice(1)}</div>
            <div class="user-menu">
                <div class="notification-bell" id="notif-bell">
                    🔔 <span class="bell-badge" id="notif-badge"></span>
                    <div class="notif-dropdown" id="notif-dropdown">
                        <div class="notif-header">Notifications</div>
                        <div id="notif-list"></div>
                    </div>
                </div>
                <div class="user-info">
                    <span class="user-name">${user.fullName}</span>
                    <span class="user-role">${user.role === 'ROLE_ADMIN' ? 'Administrator' : 'Trainee'}</span>
                </div>
                <button class="btn-logout" id="logout-btn">Logout</button>
            </div>
        `;

        document.getElementById('logout-btn').addEventListener('click', () => auth.clearSession());
    }

    // Sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        const isAdmin = auth.isAdmin();

        const menuItems = isAdmin ? [
            { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
            { id: 'users', label: 'Users', icon: '👥' },
            { id: 'trainings', label: 'Trainings', icon: '📚' },
            { id: 'tasks', label: 'Tasks', icon: '📝' },
            { id: 'attendance', label: 'Attendance', icon: '📅' },
            { id: 'performance', label: 'Performance', icon: '📊' },
            { id: 'reports', label: 'Reports', icon: '📈' },
            { id: 'notifications', label: 'Notifications', icon: '🔔' },
            { id: 'profile', label: 'Profile', icon: '👤' }
        ] : [
            { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
            { id: 'trainings', label: 'My Trainings', icon: '📚' },
            { id: 'tasks', label: 'Tasks', icon: '📝' },
            { id: 'attendance', label: 'Attendance', icon: '📅' },
            { id: 'performance', label: 'Performance', icon: '📊' },
            { id: 'notifications', label: 'Notifications', icon: '🔔' },
            { id: 'profile', label: 'Profile', icon: '👤' }
        ];

        sidebar.innerHTML = `
            <div class="brand">📚 TMS</div>
            <nav class="nav-menu">
                ${menuItems.map(item => `
                    <a href="${item.id}.html" class="nav-item ${activePage === item.id ? 'active' : ''}">
                        ${item.icon} ${item.label}
                    </a>
                `).join('')}
            </nav>
        `;
    }
}
