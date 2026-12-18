import { useState } from 'react';
import { Save, Lock, Building2 } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { getInitials, ROLE_LABELS, formatDate } from '../../utils/formatters';
import { isValidPhone } from '../../utils/validators';

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { communities, communityMembers, getUserCommunityId, showToast } = useAppData();

  const activeCommunityId = getUserCommunityId(user?.userId);
  const myCommunity = communities.find((c) => c.communityId === activeCommunityId);
  const myMembership = communityMembers.find(
    (m) => m.userId === user?.userId && m.communityId === activeCommunityId
  );

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    const errs = {};
    if (!profile.fullName.trim()) errs.fullName = 'Full name is required.';
    else if (profile.fullName.trim().length > 100) errs.fullName = 'Max 100 characters.';
    if (profile.phoneNumber && !isValidPhone(profile.phoneNumber)) {
      errs.phoneNumber = 'Enter a valid phone number (max 15 characters).';
    }
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profile.fullName.trim(),
        phoneNumber: profile.phoneNumber.trim(),
      });
      showToast('Profile details saved to database.');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pwForm.currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await changePassword(pwForm.currentPassword, pwForm.newPassword);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.');
    } catch (err) {
      setPwError(err.message || 'Unable to update password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="section-stack" style={{ maxWidth: 960 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">My Profile & Account</h1>
          <p className="page-subtitle">
            Manage your SunShare user record, community membership, and password.
          </p>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
        <div
          className="user-avatar"
          style={{ width: 78, height: 78, fontSize: '1.45rem', border: '3px solid #bbf7d0' }}
        >
          {getInitials(profile.fullName)}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.25rem' }}>{profile.fullName}</h2>
            <StatusBadge status={ROLE_LABELS[user?.role] || user?.role} variant="badge-success" />
            <StatusBadge status={user?.accountStatus || 'ACTIVE'} />
          </div>
          <p className="text-muted mt-1">
            {profile.email} • {profile.phoneNumber || 'No phone number'} • User ID #{user?.userId}
          </p>
          {myCommunity && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: '0.84rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              <Building2 size={15} />
              <span>
                {myCommunity.communityName} ({myCommunity.city}, {myCommunity.state})
              </span>
              {myMembership && (
                <span className="text-muted" style={{ fontWeight: 400 }}>
                  • Joined {formatDate(myMembership.joinedAt)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        {/* Edit Profile Form */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Edit Personal Details</h3>
              <p className="card-subtitle">Mapped directly to `users` table columns</p>
            </div>
          </div>

          {profileError && (
            <div className="alert-banner alert-danger mb-3">
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile}>
            <div className="form-grid">
              <FormInput
                label="Full Name"
                name="fullName"
                value={profile.fullName}
                onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                required
                fullWidth
                error={profileErrors.fullName}
              />
              <FormInput
                label="Email Address"
                name="email"
                value={profile.email}
                disabled
                hint="Primary unique identifier (`users.email`)"
                fullWidth
              />
              <FormInput
                label="Phone Number"
                name="phoneNumber"
                value={profile.phoneNumber}
                onChange={(e) => setProfile((p) => ({ ...p, phoneNumber: e.target.value }))}
                placeholder="+91 9820144210"
                hint="Max 15 characters (`users.phone_number`)"
                fullWidth
                error={profileErrors.phoneNumber}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Change Password</h3>
              <p className="card-subtitle">Update your account password</p>
            </div>
          </div>

          {pwError && (
            <div className="alert-banner alert-danger mb-3">
              <span>{pwError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="section-stack" style={{ gap: 14 }}>
            <FormInput
              label="Current Password"
              name="currentPassword"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              placeholder="Enter current password"
              required
            />
            <FormInput
              label="New Password"
              name="newPassword"
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 6 characters"
              required
            />
            <FormInput
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
            <div className="form-actions">
              <button type="submit" className="btn btn-outline" disabled={savingPw}>
                <Lock size={16} /> {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
