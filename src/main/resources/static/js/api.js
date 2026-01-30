const BASE_URL = window.location.origin + '/tms';

const api = {
    // Core
    async request(url, options = {}) {
        const token = localStorage.getItem('tms_token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const response = await fetch(BASE_URL + url, { ...options, headers });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || data.message || 'Request failed');
        }
        return data;
    },

    get: (url) => api.request(url, { method: 'GET' }),
    post: (url, body) => api.request(url, { method: 'POST', body: JSON.stringify(body) }),
    put: (url, body) => api.request(url, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (url) => api.request(url, { method: 'DELETE' }),

    // Auth
    auth: {
        login: (data) => api.post('/auth/login', data),
        profile: () => api.get('/auth/profile'),
        changePassword: (data) => api.post('/auth/password/change', data),
        forgotPassword: (email) => api.post('/auth/password/forgot', { email }),
        resetPassword: (token, newPassword) => api.post('/auth/password/reset', { token, newPassword })
    },

    // User
    user: {
        dashboard: () => api.get('/user/dashboard'),
        trainings: () => api.get('/user/trainings'),
        training: (id) => api.get(`/user/trainings/${id}`),
        tasks: () => api.get('/user/tasks'),
        getMySubmissions: () => api.get('/user/submissions'),
        attendance: () => api.get('/user/attendance'),
        markAttendance: (id) => api.post(`/user/attendance/${id}`),
        performance: () => api.get('/user/performance'),
        submitTask: (id, data) => api.post(`/user/tasks/${id}/submit`, data),
        getTrainingMaterials: (id) => api.get(`/user/trainings/${id}/materials`),
        notifications: () => api.get('/user/notifications'),
        markRead: (id) => api.put(`/user/notifications/${id}/read`),
        profile: () => api.get('/user/profile')
    },

    // Admin
    admin: {
        dashboard: () => api.get('/admin/dashboard'),
        users: () => api.get('/admin/users'),
        createUser: (data) => api.post('/admin/users', data),
        toggleUser: (id) => api.put(`/admin/users/${id}/toggle-status`),
        updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
        trainings: () => api.get('/admin/trainings'),
        training: (id) => api.get(`/admin/trainings/${id}`),
        createTraining: (data) => api.post('/admin/trainings', data),
        updateTraining: (id, data) => api.put(`/admin/trainings/${id}`, data),
        assignUsers: (id, userIds) => api.post(`/admin/trainings/${id}/assign`, userIds),
        getTrainingMaterials: (id) => api.get(`/admin/trainings/${id}/materials`),
        attendance: (trainingId) => api.get(`/admin/attendance/training/${trainingId}`),

        // Materials
        addMaterial: (trainingId, title, file, fileType, description = '') => {
            const formData = new FormData();
            formData.append('title', title);
            formData.append('file', file);
            formData.append('fileType', fileType);
            if (description) formData.append('description', description);

            const token = localStorage.getItem('tms_token');
            return fetch(`${BASE_URL}/admin/trainings/${trainingId}/materials`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            }).then(async res => {
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || data.message || 'Upload failed');
                return data;
            });
        },
        deleteMaterial: (id) => api.delete(`/admin/materials/${id}`),

        // Tasks
        tasks: () => api.get('/admin/submissions/pending'), // Maintain compatibility
        getAllTasks: () => api.get('/admin/tasks/all'),
        getAllSubmissions: () => api.get('/admin/submissions'),
        createTask: (data) => api.post('/admin/tasks', data),
        updateTask: (id, data) => api.put(`/admin/tasks/${id}`, data),
        deleteTask: (id) => api.delete(`/admin/tasks/${id}`),
        getSubmissions: (taskId) => api.get(`/admin/tasks/${taskId}/submissions`),
        gradeSubmission: (submissionId, data) => api.put(`/admin/submissions/${submissionId}/grade`, data),

        // Reports
        reports: () => api.get('/admin/reports'),
        userProgress: (userId) => api.get(`/admin/reports/users/${userId}`)
    }
};

export { api };
