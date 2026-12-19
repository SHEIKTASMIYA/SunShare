import api from './api';

const SESSION_KEY = 'sunshare_auth_user';

export const authService = {
  async login({ email, password }) {
    const { data } = await api.post('/api/auth/login', {
      email: String(email || '').trim(),
      password,
    });
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    return data;
  },

  async register({ fullName, email, phoneNumber, password, role }) {
    const { data } = await api.post('/api/auth/register', {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phoneNumber: phoneNumber?.trim() || null,
      password,
      role,
    });
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    return data;
  },

  getCurrentUser() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  saveSessionUser(user) {
    const existing = this.getCurrentUser();
    const merged = user?.authToken
      ? user
      : { ...user, authToken: existing?.authToken || null };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(merged));
  },

  logout() {
    sessionStorage.removeItem(SESSION_KEY);
  },
};
