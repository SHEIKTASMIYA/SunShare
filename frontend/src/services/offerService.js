import api from './api';

export const offerService = {
  async getAll() {
    const { data } = await api.get('/api/offers');
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/offers/user/${userId}`);
    return data;
  },

  async getAvailableByCommunity(communityId) {
    const { data } = await api.get(`/api/offers/community/${communityId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/offers', payload);
    return data;
  },

  async updateStatus(offerId, status) {
    const { data } = await api.put(`/api/offers/${offerId}/status`, null, {
      params: { status },
    });
    return data;
  },
};
