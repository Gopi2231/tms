import { auth } from './auth.js';
import { renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

if (auth.requireAuth() && auth.isAdmin()) {
    renderLayout('reports');
    initNotifications();
} else {
    window.location.href = 'dashboard.html';
}
