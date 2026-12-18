import api from './api';

export const notificationService = {
  async getAll() {
    const { data } = await api.get('/api/notifications');
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/notifications/user/${userId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/notifications', payload);
    return data;
  },

  async updateStatus(notificationId, status) {
    const { data } = await api.put(`/api/notifications/${notificationId}/status`, null, {
      params: { status },
    });
    return data;
  },

  async remove(notificationId) {
    const { data } = await api.delete(`/api/notifications/${notificationId}`);
    return data;
  },
};
