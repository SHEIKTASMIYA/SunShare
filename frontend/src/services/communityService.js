import api from './api';

export const communityService = {
  async getAll() {
    const { data } = await api.get('/api/communities');
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/api/communities', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/api/communities/${id}`, payload);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/api/communities/${id}`);
    return data;
  },

  // Memberships (/api/community-members)
  async getAllMembers() {
    const { data } = await api.get('/api/community-members');
    return data;
  },

  async getMembersByUser(userId) {
    const { data } = await api.get(`/api/community-members/user/${userId}`);
    return data;
  },

  async getMembersByCommunity(communityId) {
    const { data } = await api.get(`/api/community-members/community/${communityId}`);
    return data;
  },

  async joinCommunity({ communityId, userId, membershipStatus = 'ACTIVE' }) {
    const { data } = await api.post('/api/community-members', {
      communityId: Number(communityId),
      userId: Number(userId),
      membershipStatus,
    });
    return data;
  },

  async updateMembershipStatus(membershipId, status) {
    const { data } = await api.put(`/api/community-members/${membershipId}/status`, null, {
      params: { status },
    });
    return data;
  },
};
