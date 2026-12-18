import { useState, useMemo } from 'react';
import {
  MessageSquareHeart,
  Calendar,
  Users,
  Plus,
  ThumbsUp,
  Check,
  X,
  Trash2,
  Eye,
  Archive,
} from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { ROLES, POST_STATUSES, INITIATIVE_TYPES, formatDate } from '../../utils/formatters';

export default function CommunityBoard({ moderationMode = false }) {
  const { user, usersList } = useAuth();
  const {
    posts,
    participants,
    communities,
    getUserCommunityId,
    createPost,
    togglePostParticipation,
    moderatePost,
    deletePost,
    showToast,
  } = useAppData();

  const isCoordinator = user?.role === ROLES.COORDINATOR;
  const showModeration = moderationMode || isCoordinator;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [newPost, setNewPost] = useState(() => ({
    title: '',
    initiativeType: INITIATIVE_TYPES[0],
    communityId: getUserCommunityId(user?.userId) ? String(getUserCommunityId(user?.userId)) : '',
    description: '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultComm = getUserCommunityId(user?.userId);
  const effectiveCommunityId = newPost.communityId || (defaultComm ? String(defaultComm) : '');

  const getAuthorName = (createdBy) =>
    usersList.find((u) => u.userId === createdBy)?.fullName || `Member #${createdBy}`;

  const getInterestedCount = (postId) =>
    participants.filter(
      (pt) => pt.postId === postId && pt.participationStatus === 'INTERESTED'
    ).length;

  const isUserInterested = (postId) =>
    participants.some(
      (pt) =>
        pt.postId === postId &&
        pt.userId === Number(user?.userId) &&
        pt.participationStatus === 'INTERESTED'
    );

  const getCommunityName = (communityId) =>
    communities.find((c) => c.communityId === communityId)?.communityName || `Community #${communityId}`;

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (!showModeration && p.postStatus !== 'PUBLISHED' && p.createdBy !== user?.userId) {
        return false;
      }
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchesType = !typeFilter || p.initiativeType === typeFilter;
      const matchesStatus = !statusFilter || p.postStatus === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [posts, showModeration, user?.userId, search, typeFilter, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!newPost.title.trim()) errs.title = 'Title is required.';
    else if (newPost.title.trim().length > 200) errs.title = 'Max 200 characters.';
    if (!newPost.description.trim()) errs.description = 'Description is required.';
    if (!effectiveCommunityId) errs.communityId = 'Select a community.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await createPost({ ...newPost, communityId: effectiveCommunityId }, user);
      setCreateOpen(false);
      setNewPost({
        title: '',
        initiativeType: INITIATIVE_TYPES[0],
        communityId: getUserCommunityId(user?.userId) ? String(getUserCommunityId(user?.userId)) : '',
        description: '',
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to create post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleInterest = async (postId) => {
    try {
      await togglePostParticipation(postId, user.userId);
    } catch (err) {
      showToast(err.message || 'Unable to update participation.', 'error');
    }
  };

  const handleModerate = async (postId, status) => {
    try {
      await moderatePost(postId, status);
    } catch (err) {
      showToast(err.message || 'Unable to update post status.', 'error');
    }
  };

  const handleDelete = async (postId) => {
    try {
      await deletePost(postId);
    } catch (err) {
      showToast(err.message || 'Unable to remove post.', 'error');
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">
            {moderationMode ? 'Community Post Moderation' : 'Community Initiatives Board'}
          </h1>
          <p className="page-subtitle">
            {moderationMode
              ? 'Moderate `community_posts` (PENDING, PUBLISHED, REJECTED, CLOSED).'
              : 'Collaborate on shared solar arrays, equipment pooling, battery storage, and awareness drives.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Post
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-group" style={{ flex: 1 }}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search initiatives by title or description..."
          />
          <FilterDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={INITIATIVE_TYPES}
            allLabel="All Initiative Types"
          />
          {showModeration && (
            <FilterDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={POST_STATUSES}
              allLabel="All Statuses"
            />
          )}
        </div>
      </div>

      {visiblePosts.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No community initiatives found"
          description="Create a new neighborhood renewable energy initiative or clear your filters."
        />
      ) : (
        <div className="grid-cards">
          {visiblePosts.map((post) => {
            const interested = isUserInterested(post.postId);
            const interestedCount = getInterestedCount(post.postId);

            return (
              <div key={post.postId} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="status-badge badge-info">{post.initiativeType}</span>
                  <StatusBadge status={post.postStatus} />
                </div>

                <h3 style={{ fontSize: '1.05rem', lineHeight: 1.35 }}>{post.title}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
                  {post.description.length > 140
                    ? `${post.description.slice(0, 140)}...`
                    : post.description}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} /> {post.authorName || getAuthorName(post.createdBy)} • {formatDate(post.createdAt)}
                  </span>
                  <span style={{ fontSize: '0.78rem' }}>
                    {getCommunityName(post.communityId)}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--color-primary)', fontWeight: 600 }}>
                    <Users size={14} /> {interestedCount} INTERESTED
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(post)}>
                    <Eye size={14} /> View
                  </button>

                  {!moderationMode && post.postStatus === 'PUBLISHED' && (
                    <button
                      type="button"
                      className={`btn btn-sm ${interested ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleToggleInterest(post.postId)}
                    >
                      <ThumbsUp size={14} /> {interested ? 'INTERESTED (Withdraw)' : 'Express Interest'}
                    </button>
                  )}

                  {showModeration && (
                    <>
                      {post.postStatus !== 'PUBLISHED' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleModerate(post.postId, 'PUBLISHED')}
                        >
                          <Check size={14} /> Publish
                        </button>
                      )}
                      {post.postStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleModerate(post.postId, 'REJECTED')}
                        >
                          <X size={14} /> Reject
                        </button>
                      )}
                      {post.postStatus === 'PUBLISHED' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleModerate(post.postId, 'CLOSED')}
                        >
                          <Archive size={14} /> Close
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => handleDelete(post.postId)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View Post Modal */}
      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? viewing.title : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>
            Close
          </button>
        }
      >
        {viewing && (
          <div className="section-stack" style={{ gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="status-badge badge-info">{viewing.initiativeType}</span>
              <StatusBadge status={viewing.postStatus} />
            </div>
            <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>
              {viewing.description}
            </p>
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Author</div>
                <div className="detail-item-value">{viewing.authorName || getAuthorName(viewing.createdBy)}</div>
              </div>
              <div>
                <div className="detail-item-label">Community</div>
                <div className="detail-item-value">{getCommunityName(viewing.communityId)}</div>
              </div>
              <div>
                <div className="detail-item-label">Posted On</div>
                <div className="detail-item-value">{formatDate(viewing.createdAt)}</div>
              </div>
              <div>
                <div className="detail-item-label">Interested Participants</div>
                <div className="detail-item-value">{getInterestedCount(viewing.postId)}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Post Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setSubmitError('');
        }}
        title="Create Community Initiative Post"
      >
        {submitError && (
          <div className="alert-banner alert-danger mb-3">
            <span>{submitError}</span>
          </div>
        )}
        <form onSubmit={handleCreate} className="section-stack" style={{ gap: 14 }}>
          <FormInput
            label="Initiative Title"
            name="title"
            value={newPost.title}
            onChange={(e) => setNewPost((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g., Group Solar Inverter Servicing Drive"
            required
            error={errors.title}
          />
          <FormInput
            label="Initiative Type"
            name="initiativeType"
            type="select"
            value={newPost.initiativeType}
            onChange={(e) => setNewPost((p) => ({ ...p, initiativeType: e.target.value }))}
            options={INITIATIVE_TYPES}
          />
          <FormInput
            label="Community"
            name="communityId"
            type="select"
            value={effectiveCommunityId}
            onChange={(e) => setNewPost((p) => ({ ...p, communityId: e.target.value }))}
            options={communities.map((c) => ({
              value: String(c.communityId),
              label: c.communityName,
            }))}
            required
            error={errors.communityId}
          />
          <FormInput
            label="Description"
            name="description"
            type="textarea"
            rows={4}
            value={newPost.description}
            onChange={(e) => setNewPost((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe goals and how community members can participate..."
            required
            error={errors.description}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Post'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
