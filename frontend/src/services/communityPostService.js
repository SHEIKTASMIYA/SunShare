import api from './api';

export const communityPostService = {
  async getAll() {
    const { data } = await api.get('/api/community-posts');
    return data;
  },

  async getByCommunity(communityId) {
    const { data } = await api.get(`/api/community-posts/community/${communityId}`);
    return data;
  },

  async getByUser(userId) {
    const { data } = await api.get(`/api/community-posts/user/${userId}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/community-posts', {
      ...payload,
      postStatus: 'PENDING', // Required by CommunityPostService validation
    });
    return data;
  },

  async update(postId, payload) {
    const { data } = await api.put(`/api/community-posts/${postId}`, payload);
    return data;
  },

  async updateStatus(postId, status) {
    const { data } = await api.put(`/api/community-posts/${postId}/status`, null, {
      params: { status },
    });
    return data;
  },

  async remove(postId) {
    const { data } = await api.delete(`/api/community-posts/${postId}`);
    return data;
  },

  // Participants (/api/initiative-participants)
  async getAllParticipants() {
    const { data } = await api.get('/api/initiative-participants');
    return data;
  },

  async getParticipantsByPost(postId) {
    const { data } = await api.get(`/api/initiative-participants/post/${postId}`);
    return data;
  },

  async getParticipantsByUser(userId) {
    const { data } = await api.get(`/api/initiative-participants/user/${userId}`);
    return data;
  },

  async joinInitiative(postId, userId) {
    const { data } = await api.post('/api/initiative-participants', {
      postId: Number(postId),
      userId: Number(userId),
      participationStatus: 'INTERESTED',
    });
    return data;
  },

  async updateParticipationStatus(participationId, status) {
    const { data } = await api.put(`/api/initiative-participants/${participationId}/status`, null, {
      params: { status },
    });
    return data;
  },
};
