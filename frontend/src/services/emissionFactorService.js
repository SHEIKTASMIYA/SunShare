import api from './api';

export const emissionFactorService = {
  async getAll() {
    const { data } = await api.get('/api/emission-factors');
    return data;
  },

  async getByRegion(region) {
    const { data } = await api.get(`/api/emission-factors/region/${encodeURIComponent(region)}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/emission-factors', payload);
    return data;
  },

  async update(factorId, payload) {
    const { data } = await api.put(`/api/emission-factors/${factorId}`, payload);
    return data;
  },

  async remove(factorId) {
    const { data } = await api.delete(`/api/emission-factors/${factorId}`);
    return data;
  },
};
