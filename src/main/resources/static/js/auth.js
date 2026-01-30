/**
 * TMS Auth Module
 */
export const auth = {
    setSession(data) {
        localStorage.setItem('tms_token', data.token);
        localStorage.setItem('tms_user', JSON.stringify(data.user));
    },

    getUser() {
        const user = localStorage.getItem('tms_user');
        return user ? JSON.parse(user) : null;
    },

    getToken() {
        return localStorage.getItem('tms_token');
    },

    clearSession() {
        localStorage.clear();
        window.location.href = 'login.html';
    },

    isAuthenticated() {
        const token = this.getToken();
        if (!token) return false;

        try {
            if (this.isTokenExpired(token)) {
                this.clearSession();
                return false;
            }
            return true;
        } catch (e) {
            console.error("Token validation error", e);
            this.clearSession();
            return false;
        }
    },

    isTokenExpired(token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const expiry = payload.exp;
            if (expiry) {
                return Date.now() >= expiry * 1000;
            }
            return false;
        } catch (e) {
            return true;
        }
    },

    isAdmin() {
        const user = this.getUser();
        return user?.role === 'ROLE_ADMIN';
    },

    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = 'login.html';
            return null;
        }
        return this.getUser();
    }
};
