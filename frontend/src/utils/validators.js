export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const trimmed = String(phone || '').trim();
  if (!trimmed) return true; // phone_number is nullable in users table
  return trimmed.length <= 15 && /^[+]?[\d\s-]{8,15}$/.test(trimmed);
}

export function validateRegistrationForm(values, requireCommunity = true) {
  const errors = {};
  if (!values.fullName?.trim()) errors.fullName = 'Full name is required.';
  else if (values.fullName.trim().length > 100) errors.fullName = 'Max 100 characters.';

  if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address.';
  else if (values.email.trim().length > 150) errors.email = 'Max 150 characters.';

  if (values.phoneNumber && !isValidPhone(values.phoneNumber)) {
    errors.phoneNumber = 'Enter a valid phone number (max 15 characters).';
  }
  if (!values.password || values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (!values.role || !['PROSUMER', 'MEMBER', 'COORDINATOR'].includes(values.role)) {
    errors.role = 'Please select a valid role.';
  }
  if (requireCommunity && !values.communityId) {
    errors.communityId = 'Please select a community to join.';
  }
  return errors;
}

export function validateInstallationForm(values) {
  const errors = {};
  if (!values.installationName?.trim()) {
    errors.installationName = 'Installation name is required.';
  } else if (values.installationName.trim().length > 150) {
    errors.installationName = 'Max 150 characters.';
  }
  if (values.installationType && values.installationType.length > 50) {
    errors.installationType = 'Max 50 characters.';
  }
  if (!values.capacityKw || Number(values.capacityKw) <= 0) {
    errors.capacityKw = 'Capacity must be greater than 0 kW.';
  }
  if (!values.communityId) {
    errors.communityId = 'Community selection is required.';
  }
  if (values.location && values.location.length > 255) {
    errors.location = 'Location must not exceed 255 characters.';
  }
  if (!values.commissioningDate) {
    errors.commissioningDate = 'Commissioning date is required.';
  }
  return errors;
}

export function validateReadingDates(periodStart, periodEnd) {
  const errors = {};
  if (!periodStart) errors.periodStart = 'Period start date is required.';
  if (!periodEnd) errors.periodEnd = 'Period end date is required.';
  if (periodStart && periodEnd && periodEnd < periodStart) {
    errors.periodEnd = 'Period end date must be on or after period start date.';
  }
  return errors;
}
