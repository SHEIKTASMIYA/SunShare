import api from './api';

export const userService = {
  async getAll() {
    const { data } = await api.get('/api/users');
    return data;
  },

  async getDirectory() {
    const { data } = await api.get('/api/users/directory');
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/users/${id}`);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/api/users/${id}`, payload);
    return data;
  },

  async updateStatus(id, status) {
    const { data } = await api.put(`/api/users/${id}/status`, null, {
      params: { status },
    });
    return data;
  },

  async changePassword(id, { currentPassword, newPassword }) {
    const { data } = await api.put(`/api/users/${id}/password`, {
      currentPassword,
      newPassword,
    });
    return data;
  },
};
