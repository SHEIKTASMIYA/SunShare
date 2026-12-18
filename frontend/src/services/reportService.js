import api from './api';

export const reportService = {
  async getCommunityAnalytics(communityId) {
    const { data } = await api.get(`/api/analytics/community/${communityId}`);
    return data;
  },

  async getUserAnalytics(userId) {
    const { data } = await api.get(`/api/analytics/user/${userId}`);
    return data;
  },

  async getMonthlyTrends(communityId) {
    const { data } = await api.get(`/api/analytics/monthly/${communityId}`);
    return data;
  },

  async getEnvironmentalImpact(communityId) {
    const { data } = await api.get(`/api/analytics/environmental/${communityId}`);
    return data;
  },

  async getDashboardSummary(communityId) {
    const { data } = await api.get(`/api/analytics/dashboard/${communityId}`);
    return data;
  },

  async getAllSurplus() {
    const { data } = await api.get('/api/surplus');
    return data;
  },

  async getUserSurplus(userId) {
    const { data } = await api.get(`/api/surplus/user/${userId}`);
    return data;
  },
};
