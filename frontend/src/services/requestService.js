import api from './api';

export const requestService = {
  async getAll() {
    const { data } = await api.get('/api/requests');
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/requests/user/${userId}`);
    return data;
  },

  async getPendingByCommunity(communityId) {
    const { data } = await api.get(`/api/requests/community/${communityId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/requests', payload);
    return data;
  },

  async updateStatus(requestId, status) {
    const { data } = await api.put(`/api/requests/${requestId}/status`, null, {
      params: { status },
    });
    return data;
  },
};
