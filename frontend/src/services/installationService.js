import api from './api';

export const installationService = {
  async getAll() {
    const { data } = await api.get('/api/installations');
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/installations/user/${userId}`);
    return data;
  },

  async getByCommunity(communityId) {
    const { data } = await api.get(`/api/installations/community/${communityId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/installations', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/api/installations/${id}`, payload);
    return data;
  },

  async remove(id) {
    const { data } = await api.delete(`/api/installations/${id}`);
    return data;
  },
};
