import api from './api';

export const allocationService = {
  async getAll() {
    const { data } = await api.get('/api/allocations');
    return data;
  },

  async getByOffer(offerId) {
    const { data } = await api.get(`/api/allocations/offer/${offerId}`);
    return data;
  },

  async getByRequest(requestId) {
    const { data } = await api.get(`/api/allocations/request/${requestId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/allocations', payload);
    return data;
  },

  async updateStatus(allocationId, status) {
    const { data } = await api.put(`/api/allocations/${allocationId}/status`, null, {
      params: { status },
    });
    return data;
  },
};
