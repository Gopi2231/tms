import { api } from './api.js';
import { auth } from './auth.js';
import { utils, renderLayout } from './utils.js';
import { initNotifications } from './notifications.js';

/* ================= INIT ================= */

const user = auth.requireAuth();
if (user) {
    renderLayout('dashboard');
    initNotifications();
    initDashboard();
}

document.getElementById('date-display').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

async function initDashboard() {
    const isAdmin = auth.isAdmin();

    // Parallel loading
    await Promise.all([
        loadStats(isAdmin),
        loadChart(isAdmin),
        loadActivity()
    ]);
}

/* ================= STATS ================= */

async function loadStats(isAdmin) {
    const container = document.getElementById('stats-grid');

    try {
        const res = isAdmin ? await api.admin.dashboard() : await api.user.dashboard();
        const data = res.data;

        if (isAdmin) {
            container.innerHTML = `
                ${statCard('👥', data.totalUsers || 0, 'Total Users', 'info')}
                ${statCard('📚', data.activeTrainings || 0, 'Active Trainings', 'primary')}
                ${statCard('📝', data.pendingTasks || 0, 'Pending Reviews', 'warning')}
                ${statCard('✅', '98%', 'System Up', 'success')}
            `;
        } else {
            container.innerHTML = `
                ${statCard('📚', data.assignedTrainings || 0, 'My Trainings', 'primary')}
                ${statCard('📝', data.pendingTasks || 0, 'Tasks Due', 'warning')}
                ${statCard('📊', (data.attendancePercentage || 0) + '%', 'Attendance', 'info')}
                ${statCard('🏆', data.completedTrainings || 0, 'Completed', 'success')} 
            `;
        }
    } catch (e) {
        container.innerHTML = `<div class="card col-span-4 text-danger">Error loading stats</div>`;
    }
}

function statCard(icon, value, label, color) {
    // Color mapping for icon bg
    const colorMap = {
        primary: '#eef2ff',
        success: '#d1fae5',
        warning: '#fef3c7',
        info: '#dbeafe'
    };
    const textMap = {
        primary: '#4f46e5',
        success: '#059669',
        warning: '#d97706',
        info: '#2563eb'
    };

    return `
        <div class="card stat-card">
            <div class="flex-between align-start">
                <div>
                    <div class="stat-value">${value}</div>
                    <div class="stat-label">${label}</div>
                </div>
                <div style="background:${colorMap[color]}; color:${textMap[color]}; width:40px; height:40px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
                    ${icon}
                </div>
            </div>
            
        </div>
    `;
}

/* ================= CHART ================= */

async function loadChart(isAdmin) {
    const container = document.getElementById('chart-container');
    // Mock Data for visualization (since we don't have historical API)
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const values = [65, 40, 80, 55, 90, 70, 85]; // Dummy percentages

    container.innerHTML = days.map((day, i) => `
        <div class="chart-bar-group">
            <div class="chart-bar" style="height: 100%;">
                <div style="height: ${values[i]}%; background: linear-gradient(to top, var(--primary), #818cf8); border-radius:4px; width:100%; position:absolute; bottom:0; transition: height 1s ease 0.2s;"></div>
            </div>
            <span class="chart-label mt-2">${day}</span>
        </div>
    `).join('');
}

/* ================= ACTIVITY ================= */

async function loadActivity() {
    const container = document.getElementById('activity-feed');
    try {
        const res = await api.user.notifications(); // Use notifications as feed
        const activities = res.data || [];

        if (activities.length === 0) {
            container.innerHTML = `<div class="text-center text-muted py-4">No recent activity</div>`;
            return;
        }

        container.innerHTML = activities.slice(0, 5).map(n => `
            <div class="activity-item">
                <div class="activity-icon">
                    🔔
                </div>
                <div class="activity-content">
                    <h4>${n.title}</h4>
                    <p>${n.message}</p>
                    <small class="text-muted" style="font-size:0.7rem">${utils.formatDate(n.createdAt)}</small>
                </div>
            </div>
        `).join('');

    } catch (e) {
        container.innerHTML = `<div class="text-danger">Failed to load activity</div>`;
    }
}
