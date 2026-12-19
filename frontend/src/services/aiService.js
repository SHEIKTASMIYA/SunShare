import api from './api';

export const aiService = {
  async getDashboard(params = {}) {
    const { data } = await api.get('/api/ai/dashboard', { params });
    return data;
  },

  async getModelsStatus() {
    const { data } = await api.get('/api/ai/models/status');
    return data;
  },

  async getAnomalies(communityId) {
    const params = communityId ? { communityId } : {};
    const { data } = await api.get('/api/ai/anomalies', { params });
    return data;
  },

  async checkReadingAnomaly(readingId) {
    const { data } = await api.post(`/api/ai/anomaly/check/${readingId}`);
    return data;
  },

  async reviewAnomaly(alertId, { reviewStatus, reviewNotes }) {
    const { data } = await api.patch(`/api/ai/anomalies/${alertId}/review`, {
      reviewStatus,
      reviewNotes,
    });
    return data;
  },

  async getConsumptionPrediction(params = {}) {
    const { data } = await api.get('/api/ai/predictions/consumption', { params });
    return data;
  },

  async runConsumptionPrediction(payload = {}) {
    const { data } = await api.post('/api/ai/predictions/consumption', payload);
    return data;
  },

  async getGenerationPrediction(params = {}) {
    const { data } = await api.get('/api/ai/predictions/generation', { params });
    return data;
  },

  async runGenerationPrediction(payload = {}) {
    const { data } = await api.post('/api/ai/predictions/generation', payload);
    return data;
  },

  async getRecommendations(includeDismissed = false) {
    const { data } = await api.get('/api/ai/recommendations', {
      params: { includeDismissed },
    });
    return data;
  },

  async generateRecommendations(payload = {}) {
    const { data } = await api.post('/api/ai/recommendations/generate', payload);
    return data;
  },

  async dismissRecommendation(recommendationId) {
    const { data } = await api.patch(`/api/ai/recommendations/${recommendationId}/dismiss`);
    return data;
  },
};
