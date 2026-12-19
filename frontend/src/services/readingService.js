import api from './api';

export const readingService = {
  async getAll() {
    const { data } = await api.get('/api/readings');
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/readings/user/${userId}`);
    return data;
  },

  async getPending() {
    const { data } = await api.get('/api/readings/pending');
    return data;
  },

  async getDataQuality(params = {}) {
    const { data } = await api.get('/api/readings/quality', { params });
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/readings', payload);
    return data;
  },

  async approve(readingId) {
    const { data } = await api.put(`/api/readings/${readingId}/approve`);
    return data;
  },

  async reject(readingId) {
    const { data } = await api.put(`/api/readings/${readingId}/reject`);
    return data;
  },

  // Reading Reviews (/api/reading-reviews)
  async getAllReviews() {
    const { data } = await api.get('/api/reading-reviews');
    return data;
  },

  async getReviewsByReading(readingId) {
    const { data } = await api.get(`/api/reading-reviews/reading/${readingId}`);
    return data;
  },

  async submitReview(payload) {
    const { data } = await api.post('/api/reading-reviews', payload);
    return data;
  },
};
