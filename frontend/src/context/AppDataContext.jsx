import { useState, useCallback, useEffect } from 'react';
import { AppDataContext } from './contexts';
import { useAuth } from '../hooks/useAuth';
import { communityService } from '../services/communityService';
import { installationService } from '../services/installationService';
import { readingService } from '../services/readingService';
import { offerService } from '../services/offerService';
import { requestService } from '../services/requestService';
import { allocationService } from '../services/allocationService';
import { communityPostService } from '../services/communityPostService';
import { emissionFactorService } from '../services/emissionFactorService';
import { notificationService } from '../services/notificationService';
import { reportService } from '../services/reportService';

function normalizeNotifications(list) {
  if (!Array.isArray(list)) return [];
  return list.map((n) => ({
    ...n,
    isRead: Boolean(n.isRead),
  }));
}

export function AppDataProvider({ children }) {
  const { user, refreshUsers } = useAuth();

  const [communities, setCommunities] = useState([]);
  const [communityMembers, setCommunityMembers] = useState([]);
  const [installations, setInstallations] = useState([]);
  const [readings, setReadings] = useState([]);
  const [readingReviews, setReadingReviews] = useState([]);
  const [posts, setPosts] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [emissionFactors, setEmissionFactors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [offers, setOffers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [allocations, setAllocations] = useState([]);

  const [userSurplus, setUserSurplus] = useState(null);
  const [userAnalytics, setUserAnalytics] = useState(null);
  const [communityAnalytics, setCommunityAnalytics] = useState(null);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [environmentalImpact, setEnvironmentalImpact] = useState(null);
  const [dashboardSummary, setDashboardSummary] = useState(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUserId = user?.userId;

  const refreshData = useCallback(async () => {
    try {
      const commList = await communityService.getAll();
      setApiError('');
      const safeCommunities = Array.isArray(commList) ? commList : [];
      setCommunities(safeCommunities);

      if (!currentUserId) {
        setCommunityMembers([]);
        setInstallations([]);
        setReadings([]);
        setReadingReviews([]);
        setPosts([]);
        setParticipants([]);
        setEmissionFactors([]);
        setNotifications([]);
        setOffers([]);
        setRequests([]);
        setAllocations([]);
        setUserSurplus(null);
        setUserAnalytics(null);
        setCommunityAnalytics(null);
        setMonthlyTrends([]);
        setEnvironmentalImpact(null);
        setDashboardSummary(null);
        return;
      }

      setDataLoading(true);
      const [
        membersRes,
        installRes,
        readingsRes,
        reviewsRes,
        postsRes,
        participantsRes,
        factorsRes,
        notifRes,
        offersRes,
        requestsRes,
        allocRes,
        surplusRes,
        userStatsRes,
      ] = await Promise.allSettled([
        communityService.getAllMembers(),
        installationService.getAll(),
        readingService.getAll(),
        readingService.getAllReviews(),
        communityPostService.getAll(),
        communityPostService.getAllParticipants(),
        emissionFactorService.getAll(),
        notificationService.getByUser(currentUserId),
        offerService.getAll(),
        requestService.getAll(),
        allocationService.getAll(),
        reportService.getUserSurplus(currentUserId),
        reportService.getUserAnalytics(currentUserId),
      ]);

      const safeMembers = membersRes.status === 'fulfilled' && Array.isArray(membersRes.value)
        ? membersRes.value
        : [];
      setCommunityMembers(safeMembers);
      setInstallations(installRes.status === 'fulfilled' && Array.isArray(installRes.value) ? installRes.value : []);
      setReadings(readingsRes.status === 'fulfilled' && Array.isArray(readingsRes.value) ? readingsRes.value : []);
      setReadingReviews(reviewsRes.status === 'fulfilled' && Array.isArray(reviewsRes.value) ? reviewsRes.value : []);
      setPosts(postsRes.status === 'fulfilled' && Array.isArray(postsRes.value) ? postsRes.value : []);
      setParticipants(participantsRes.status === 'fulfilled' && Array.isArray(participantsRes.value) ? participantsRes.value : []);
      setEmissionFactors(factorsRes.status === 'fulfilled' && Array.isArray(factorsRes.value) ? factorsRes.value : []);
      setNotifications(notifRes.status === 'fulfilled' ? normalizeNotifications(notifRes.value) : []);
      setOffers(offersRes.status === 'fulfilled' && Array.isArray(offersRes.value) ? offersRes.value : []);
      setRequests(requestsRes.status === 'fulfilled' && Array.isArray(requestsRes.value) ? requestsRes.value : []);
      setAllocations(allocRes.status === 'fulfilled' && Array.isArray(allocRes.value) ? allocRes.value : []);
      setUserSurplus(surplusRes.status === 'fulfilled' ? surplusRes.value : null);
      setUserAnalytics(userStatsRes.status === 'fulfilled' ? userStatsRes.value : null);

      const userMembership =
        safeMembers.find((m) => m.userId === currentUserId && m.membershipStatus === 'ACTIVE') ||
        safeMembers.find((m) => m.userId === currentUserId);
      const targetCommunityId = userMembership?.communityId || safeCommunities[0]?.communityId;

      if (targetCommunityId) {
        const [commStatsRes, trendsRes, envRes, dashRes] = await Promise.allSettled([
          reportService.getCommunityAnalytics(targetCommunityId),
          reportService.getMonthlyTrends(targetCommunityId),
          reportService.getEnvironmentalImpact(targetCommunityId),
          reportService.getDashboardSummary(targetCommunityId),
        ]);
        setCommunityAnalytics(commStatsRes.status === 'fulfilled' ? commStatsRes.value : null);
        setMonthlyTrends(trendsRes.status === 'fulfilled' && Array.isArray(trendsRes.value) ? trendsRes.value : []);
        setEnvironmentalImpact(envRes.status === 'fulfilled' ? envRes.value : null);
        setDashboardSummary(dashRes.status === 'fulfilled' ? dashRes.value : null);
      } else {
        setCommunityAnalytics(null);
        setMonthlyTrends([]);
        setEnvironmentalImpact(null);
        setDashboardSummary(null);
      }

      await refreshUsers();
    } catch (err) {
      setApiError(err.message || 'Failed to sync SunShare data from server.');
    } finally {
      setDataLoading(false);
    }
  }, [currentUserId, refreshUsers]);

  useEffect(() => {
    Promise.resolve().then(() => {
      refreshData();
    });
  }, [refreshData]);

  const fetchCommunityAnalytics = useCallback(async (communityId) => {
    if (!communityId) return null;
    const [statsRes, trendsRes, envRes, dashRes] = await Promise.allSettled([
      reportService.getCommunityAnalytics(communityId),
      reportService.getMonthlyTrends(communityId),
      reportService.getEnvironmentalImpact(communityId),
      reportService.getDashboardSummary(communityId),
    ]);
    return {
      analytics: statsRes.status === 'fulfilled' ? statsRes.value : null,
      monthlyTrends: trendsRes.status === 'fulfilled' && Array.isArray(trendsRes.value) ? trendsRes.value : [],
      environmentalImpact: envRes.status === 'fulfilled' ? envRes.value : null,
      dashboardSummary: dashRes.status === 'fulfilled' ? dashRes.value : null,
    };
  }, []);

  const pushNotification = useCallback(async (userId, title, message, notificationType = 'SYSTEM') => {
    try {
      await notificationService.create({
        userId: Number(userId),
        title,
        message,
        notificationType,
      });
    } catch {
      // Secondary notification dispatch should never abort the primary transaction
    }
  }, []);

  // Helper: get user's primary active communityId (returns null if no community exists yet)
  const getUserCommunityId = useCallback(
    (userId) => {
      const active = communityMembers.find(
        (m) => m.userId === Number(userId) && m.membershipStatus === 'ACTIVE'
      );
      if (active) return active.communityId;
      const anyMember = communityMembers.find((m) => m.userId === Number(userId));
      return anyMember ? anyMember.communityId : communities[0]?.communityId || null;
    },
    [communityMembers, communities]
  );

  // Communities & Memberships
  const addCommunity = useCallback(
    async (payload, coordinator) => {
      await communityService.create({
        communityName: payload.communityName.trim(),
        description: payload.description?.trim() || '',
        address: payload.address?.trim() || '',
        city: payload.city?.trim() || '',
        state: payload.state?.trim() || '',
        postalCode: payload.postalCode?.trim() || '',
        coordinatorId: coordinator.userId,
      });
      await refreshData();
      showToast(`Community "${payload.communityName.trim()}" created.`);
    },
    [refreshData, showToast]
  );

  const updateCommunity = useCallback(
    async (communityId, updates) => {
      const existing = communities.find((c) => c.communityId === Number(communityId));
      await communityService.update(communityId, {
        communityName: updates.communityName ?? existing?.communityName,
        description: updates.description ?? existing?.description,
        address: updates.address ?? existing?.address,
        city: updates.city ?? existing?.city,
        state: updates.state ?? existing?.state,
        postalCode: updates.postalCode ?? existing?.postalCode,
        coordinatorId: updates.coordinatorId ?? existing?.coordinatorId ?? user?.userId,
      });
      await refreshData();
      showToast('Community updated.');
    },
    [communities, user?.userId, refreshData, showToast]
  );

  const assignCommunityMember = useCallback(
    async (communityId, userId, membershipStatus = 'ACTIVE') => {
      if (!communityId || !userId) return;
      const existing = communityMembers.find(
        (m) => m.communityId === Number(communityId) && m.userId === Number(userId)
      );
      if (existing) {
        await communityService.updateMembershipStatus(existing.membershipId, membershipStatus);
      } else {
        await communityService.joinCommunity({
          communityId: Number(communityId),
          userId: Number(userId),
          membershipStatus,
        });
      }
      await refreshData();
    },
    [communityMembers, refreshData]
  );

  // Installations (`installations`)
  const addInstallation = useCallback(
    async (payload, actingUser) => {
      const resolvedCommunityId = Number(payload.communityId || getUserCommunityId(actingUser.userId));
      if (!resolvedCommunityId) {
        throw new Error('A community must exist before registering an installation.');
      }
      await installationService.create({
        userId: actingUser.userId,
        communityId: resolvedCommunityId,
        installationName: payload.installationName.trim(),
        installationType: payload.installationType || 'Residential Rooftop',
        capacityKw: Number(payload.capacityKw),
        location: payload.location?.trim() || '',
        commissioningDate: payload.commissioningDate,
      });
      await refreshData();
      showToast(`Installation "${payload.installationName.trim()}" registered.`);
    },
    [getUserCommunityId, refreshData, showToast]
  );

  const updateInstallation = useCallback(
    async (installationId, updates) => {
      const existing = installations.find((ins) => ins.installationId === Number(installationId));
      await installationService.update(installationId, {
        installationName: updates.installationName ?? existing?.installationName,
        installationType: updates.installationType ?? existing?.installationType,
        capacityKw: Number(updates.capacityKw ?? existing?.capacityKw),
        location: updates.location !== undefined ? updates.location : existing?.location,
        commissioningDate: updates.commissioningDate ?? existing?.commissioningDate,
        installationStatus: updates.installationStatus ?? existing?.installationStatus ?? 'ACTIVE',
      });
      await refreshData();
      showToast('Installation updated.');
    },
    [installations, refreshData, showToast]
  );

  const deleteInstallation = useCallback(
    async (installationId) => {
      await installationService.remove(installationId);
      await refreshData();
      showToast('Installation removed.', 'warning');
    },
    [refreshData, showToast]
  );

  // Energy Readings (`energy_readings`)
  const submitReading = useCallback(
    async (payload, actingUser) => {
      const isInstallation = payload.readingSource === 'INSTALLATION';
      if (isInstallation && !payload.installationId) {
        throw new Error('Please select an installation when submitting an installation reading.');
      }
      if (payload.periodEnd < payload.periodStart) {
        throw new Error('Period end date must be on or after period start date.');
      }

      const resolvedCommunityId = Number(payload.communityId || getUserCommunityId(actingUser.userId));
      if (!resolvedCommunityId) {
        throw new Error('You must belong to a community before submitting readings.');
      }

      await readingService.create({
        userId: actingUser.userId,
        installationId: isInstallation ? Number(payload.installationId) : null,
        communityId: resolvedCommunityId,
        readingSource: payload.readingSource,
        periodStart: payload.periodStart,
        periodEnd: payload.periodEnd,
        generationKwh: isInstallation ? Number(payload.generationKwh || 0) : 0,
        consumptionKwh:
          payload.consumptionKwh !== '' && payload.consumptionKwh !== null && payload.consumptionKwh !== undefined
            ? Number(payload.consumptionKwh)
            : 0,
        gridImportKwh:
          payload.gridImportKwh !== '' && payload.gridImportKwh !== null && payload.gridImportKwh !== undefined
            ? Number(payload.gridImportKwh)
            : null,
        gridExportKwh:
          payload.gridExportKwh !== '' && payload.gridExportKwh !== null && payload.gridExportKwh !== undefined
            ? Number(payload.gridExportKwh)
            : null,
        selfConsumptionKwh:
          payload.selfConsumptionKwh !== '' && payload.selfConsumptionKwh !== null && payload.selfConsumptionKwh !== undefined
            ? Number(payload.selfConsumptionKwh)
            : null,
      });

      await pushNotification(
        actingUser.userId,
        'Reading Submitted',
        `Reading (${payload.periodStart} to ${payload.periodEnd}) submitted with status PENDING.`,
        'READING_SUBMITTED'
      );
      await refreshData();
      showToast('Energy reading submitted for coordinator review.');
    },
    [getUserCommunityId, pushNotification, refreshData, showToast]
  );

  // Reading Reviews (`reading_reviews` + updates `energy_readings.status` transactionally)
  const reviewReading = useCallback(
    async (readingId, reviewStatus, reviewComments, coordinator) => {
      const target = readings.find((r) => r.readingId === Number(readingId));
      await readingService.submitReview({
        readingId: Number(readingId),
        coordinatorId: coordinator.userId,
        reviewStatus,
        reviewComments: reviewComments || '',
      });
      if (target) {
        await pushNotification(
          target.userId,
          `Reading ${reviewStatus}`,
          reviewStatus === 'APPROVED'
            ? `Your reading #${target.readingId} (${target.periodStart} to ${target.periodEnd}) was APPROVED.`
            : `Your reading #${target.readingId} was REJECTED: ${reviewComments}`,
          reviewStatus === 'APPROVED' ? 'READING_APPROVED' : 'READING_REJECTED'
        );
      }
      await refreshData();
      showToast(
        `Reading #${readingId} marked as ${reviewStatus}.`,
        reviewStatus === 'APPROVED' ? 'success' : 'warning'
      );
    },
    [readings, pushNotification, refreshData, showToast]
  );

  // Energy Offers (`energy_offers`)
  const createOffer = useCallback(
    async (payload, actingUser) => {
      await offerService.create({
        userId: actingUser.userId,
        installationId: Number(payload.installationId),
        communityId: Number(payload.communityId),
        readingId: Number(payload.readingId),
        offeredKwh: Number(payload.offeredKwh),
        pricePerKwh: Number(payload.pricePerKwh || 0),
        availableFrom: payload.availableFrom,
        availableUntil: payload.availableUntil,
      });
      await refreshData();
      showToast(`Energy Offer published (${Number(payload.offeredKwh)} kWh).`);
    },
    [refreshData, showToast]
  );

  const updateOfferStatus = useCallback(
    async (offerId, status) => {
      await offerService.updateStatus(offerId, status);
      await refreshData();
      showToast(`Offer #${offerId} updated to ${status}.`);
    },
    [refreshData, showToast]
  );

  // Energy Requests (`energy_requests`)
  const createRequest = useCallback(
    async (payload, actingUser) => {
      const resolvedCommunityId = Number(payload.communityId || getUserCommunityId(actingUser.userId));
      if (!resolvedCommunityId) {
        throw new Error('Community selection is required before submitting an energy request.');
      }
      await requestService.create({
        userId: actingUser.userId,
        communityId: resolvedCommunityId,
        requestedKwh: Number(payload.requestedKwh),
        pricePerKwh:
          payload.pricePerKwh !== '' && payload.pricePerKwh !== null && payload.pricePerKwh !== undefined
            ? Number(payload.pricePerKwh)
            : null,
        requestDate: payload.requestDate,
        requiredUntil: payload.requiredUntil || null,
      });
      await refreshData();
      showToast(`Energy Request submitted (${Number(payload.requestedKwh)} kWh).`);
    },
    [getUserCommunityId, refreshData, showToast]
  );

  const updateRequestStatus = useCallback(
    async (requestId, status) => {
      const target = requests.find((r) => r.requestId === Number(requestId));
      await requestService.updateStatus(requestId, status);
      if (target) {
        await pushNotification(
          target.userId,
          `Energy Request ${status}`,
          `Your energy request #${requestId} (${target.requestedKwh} kWh) is now ${status}.`,
          'REQUEST_UPDATED'
        );
      }
      await refreshData();
      showToast(`Request #${requestId} updated to ${status}.`);
    },
    [requests, pushNotification, refreshData, showToast]
  );

  // Energy Allocations (`energy_allocations`)
  const createAllocation = useCallback(
    async (payload) => {
      const offerId = Number(payload.offerId);
      const requestId = Number(payload.requestId);
      await allocationService.create({
        offerId,
        requestId,
        allocatedKwh: Number(payload.allocatedKwh),
      });

      const offer = offers.find((o) => o.offerId === offerId);
      const req = requests.find((r) => r.requestId === requestId);
      if (offer) {
        await pushNotification(
          offer.userId,
          'Energy Allocation Created',
          `Offer #${offerId} matched with Request #${requestId} (${Number(payload.allocatedKwh)} kWh).`,
          'ALLOCATION_CREATED'
        );
      }
      if (req) {
        await pushNotification(
          req.userId,
          'Energy Request Allocated',
          `Request #${requestId} has been allocated ${Number(payload.allocatedKwh)} kWh from Offer #${offerId}.`,
          'ALLOCATION_CREATED'
        );
      }

      await refreshData();
      showToast(`Allocation created for Offer #${offerId} -> Request #${requestId}.`);
    },
    [offers, requests, pushNotification, refreshData, showToast]
  );

  const updateAllocationStatus = useCallback(
    async (allocationId, status) => {
      await allocationService.updateStatus(allocationId, status);
      await refreshData();
      showToast(`Allocation #${allocationId} updated to ${status}.`);
    },
    [refreshData, showToast]
  );

  // Community Posts (`community_posts` -> created with PENDING per backend rule)
  const createPost = useCallback(
    async (payload, actingUser) => {
      const resolvedCommunityId = Number(payload.communityId || getUserCommunityId(actingUser.userId));
      if (!resolvedCommunityId) {
        throw new Error('Community selection is required to create a post.');
      }
      await communityPostService.create({
        communityId: resolvedCommunityId,
        createdBy: actingUser.userId,
        title: payload.title.trim(),
        description: payload.description.trim(),
        initiativeType: payload.initiativeType,
        postStatus: 'PENDING',
      });
      await refreshData();
      showToast('Post submitted with status PENDING for coordinator moderation.');
    },
    [getUserCommunityId, refreshData, showToast]
  );

  const moderatePost = useCallback(
    async (postId, postStatus) => {
      const target = posts.find((p) => p.postId === Number(postId));
      await communityPostService.updateStatus(postId, postStatus);
      if (target) {
        await pushNotification(
          target.createdBy,
          `Community Post ${postStatus}`,
          `Your post "${target.title}" is now ${postStatus}.`,
          postStatus === 'PUBLISHED' ? 'POST_PUBLISHED' : 'POST_UPDATED'
        );
      }
      await refreshData();
      showToast(`Post #${postId} marked as ${postStatus}.`);
    },
    [posts, pushNotification, refreshData, showToast]
  );

  const deletePost = useCallback(
    async (postId) => {
      await communityPostService.remove(postId);
      await refreshData();
      showToast('Community post removed.', 'warning');
    },
    [refreshData, showToast]
  );

  // Initiative Participants (`energy_initiative_participants`)
  const togglePostParticipation = useCallback(
    async (postId, userId) => {
      const existing = participants.find(
        (p) => p.postId === Number(postId) && p.userId === Number(userId)
      );
      if (existing) {
        const nextStatus = existing.participationStatus === 'INTERESTED' ? 'WITHDRAWN' : 'INTERESTED';
        await communityPostService.updateParticipationStatus(existing.participationId, nextStatus);
      } else {
        await communityPostService.joinInitiative(postId, userId);
      }
      await refreshData();
    },
    [participants, refreshData]
  );

  // Emission Factors (`emission_factors`)
  const addEmissionFactor = useCallback(
    async (payload) => {
      await emissionFactorService.create({
        region: payload.region.trim(),
        factorValue: Number(payload.factorValue),
        unit: payload.unit?.trim() || 'kg CO2e/kWh',
        sourceName: payload.sourceName?.trim() || '',
        effectiveFrom: payload.effectiveFrom,
        effectiveTo: payload.effectiveTo || null,
      });
      await refreshData();
      showToast(`Emission factor for "${payload.region.trim()}" saved.`);
    },
    [refreshData, showToast]
  );

  // Notifications (`notifications`)
  const markNotificationRead = useCallback(
    async (notificationId) => {
      await notificationService.updateStatus(notificationId, 'READ');
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === Number(notificationId) ? { ...n, isRead: true } : n))
      );
    },
    []
  );

  const markAllNotificationsRead = useCallback(
    async (userId) => {
      const unread = notifications.filter((n) => n.userId === Number(userId) && !n.isRead);
      await Promise.allSettled(
        unread.map((n) => notificationService.updateStatus(n.notificationId, 'READ'))
      );
      setNotifications((prev) =>
        prev.map((n) => (n.userId === Number(userId) ? { ...n, isRead: true } : n))
      );
      showToast('All notifications marked as read.');
    },
    [notifications, showToast]
  );

  return (
    <AppDataContext.Provider
      value={{
        communities,
        communityMembers,
        installations,
        readings,
        readingReviews,
        posts,
        participants,
        emissionFactors,
        notifications,
        offers,
        requests,
        allocations,
        userSurplus,
        userAnalytics,
        communityAnalytics,
        monthlyTrends,
        environmentalImpact,
        dashboardSummary,
        dataLoading,
        apiError,
        refreshData,
        fetchCommunityAnalytics,
        toasts,
        showToast,
        dismissToast,
        getUserCommunityId,
        addCommunity,
        updateCommunity,
        assignCommunityMember,
        addInstallation,
        updateInstallation,
        deleteInstallation,
        submitReading,
        reviewReading,
        createOffer,
        updateOfferStatus,
        createRequest,
        updateRequestStatus,
        createAllocation,
        updateAllocationStatus,
        createPost,
        moderatePost,
        deletePost,
        togglePostParticipation,
        addEmissionFactor,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}
