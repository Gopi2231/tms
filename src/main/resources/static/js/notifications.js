import { api } from './api.js';

export function initNotifications() {
    const badge = document.getElementById('notif-badge');
    const dropdown = document.getElementById('notif-dropdown');
    const bell = document.getElementById('notif-bell');
    const list = document.getElementById('notif-list');

    if (!bell || !dropdown) return;

    // Toggle Dropdown
    bell.addEventListener('click', (e) => {
        if (!e.target.closest('.notif-dropdown')) {
            dropdown.classList.toggle('show');
            if (dropdown.classList.contains('show')) {
                loadNotifications();
            }
        }
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!bell.contains(e.target)) {
            dropdown.classList.remove('show');
        }
    });

    async function loadNotifications() {
        try {
            // Admin endpoint logic usually differs, but for now assuming user logic or handling error
            // Check api.js: user.notifications, admin.sendNotification. 
            // Admin probably sees nothing or a different endpoint? 
            // Prompt says "Admin-sent notifications appear automatically". Assuming admins also get notifs or we poll user notifs.
            // Using user.notifications for everyone for now.
            const res = await api.user.notifications();
            const notifs = res.data || [];

            updateBadge(notifs);
            renderList(notifs);
        } catch (e) {
            console.error('Failed to load notifications', e);
        }
    }

    function updateBadge(notifs) {
        const unread = notifs.filter(n => !n.isRead).length;
        if (unread > 0) {
            badge.style.display = 'block';
            badge.textContent = unread > 9 ? '9+' : unread;
        } else {
            badge.style.display = 'none';
        }
    }

    function renderList(notifs) {
        if (notifs.length === 0) {
            list.innerHTML = '<div class="notif-empty">No notifications</div>';
            return;
        }

        list.innerHTML = notifs.slice(0, 5).map(n => `
            <div class="notif-item ${!n.isRead ? 'unread' : ''}" data-id="${n.id}">
                <div class="notif-header">${n.title}</div>
                <div class="notif-body">${n.message}</div>
            </div>
        `).join('');

        // Mark read click
        list.querySelectorAll('.notif-item').forEach(item => {
            item.addEventListener('click', async () => {
                const id = item.dataset.id;
                await api.user.markRead(id);
                loadNotifications(); // Reload to update UI
            });
        });
    }

    // Polling every 30s
    loadNotifications();
    setInterval(loadNotifications, 30000);
}
