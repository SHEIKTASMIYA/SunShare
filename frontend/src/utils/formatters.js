export const ROLES = {
  PROSUMER: 'PROSUMER',
  MEMBER: 'MEMBER',
  COORDINATOR: 'COORDINATOR',
};

export const ROLE_LABELS = {
  PROSUMER: 'Prosumer',
  MEMBER: 'Community Member',
  COORDINATOR: 'Cooperative Coordinator',
};

export const ROLE_HOME_ROUTES = {
  PROSUMER: '/prosumer/dashboard',
  MEMBER: '/member/dashboard',
  COORDINATOR: '/coordinator/dashboard',
};

export const READING_SOURCES = {
  INSTALLATION: 'INSTALLATION',
  MEMBER_METER: 'MEMBER_METER',
};

export const READING_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
export const POST_STATUSES = ['PENDING', 'PUBLISHED', 'REJECTED', 'CLOSED'];
export const OFFER_STATUSES = ['AVAILABLE', 'RESERVED', 'COMPLETED', 'CANCELLED'];
export const REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'ALLOCATED', 'CANCELLED'];
export const ALLOCATION_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
export const PARTICIPATION_STATUSES = {
  INTERESTED: 'INTERESTED',
  WITHDRAWN: 'WITHDRAWN',
};

export function formatNumber(val, decimals = 0) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  return Number(val).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatKwh(val) {
  if (val === null || val === undefined || val === '') return '—';
  return `${formatNumber(val, 1)} kWh`;
}

export function formatCurrency(val) {
  if (val === null || val === undefined || val === '') return '—';
  return `₹${Number(val).toFixed(2)}/kWh`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateRange(startStr, endStr) {
  if (!startStr && !endStr) return '—';
  return `${formatDate(startStr)} – ${formatDate(endStr)}`;
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'U'
  );
}

export const INITIATIVE_TYPES = [
  'Shared solar installations',
  'Group solar equipment purchasing',
  'Battery storage initiatives',
  'Energy-saving programmes',
  'Renewable-energy awareness',
];

export function estimateCo2AvoidedKg(kwh, factorValue = 0.71) {
  return Number(kwh || 0) * Number(factorValue || 0);
}

export function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}/.test(String(ym))) return String(ym || '—');
  const [year, month] = String(ym).slice(0, 7).split('-').map(Number);
  const d = new Date(year, (month || 1) - 1, 1);
  if (Number.isNaN(d.getTime())) return String(ym);
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export function buildMonthlyReadingSeries(readings = [], approvedOnly = true) {
  const byMonth = {};
  readings.forEach((r) => {
    if (approvedOnly && r.status !== 'APPROVED') return;
    const key = r.periodStart ? String(r.periodStart).slice(0, 7) : null;
    if (!key) return;
    if (!byMonth[key]) {
      byMonth[key] = {
        rawMonth: key,
        month: formatMonthLabel(key),
        generation: 0,
        consumption: 0,
        gridImport: 0,
        gridExport: 0,
      };
    }
    byMonth[key].generation += Number(r.generationKwh || 0);
    byMonth[key].consumption += Number(r.consumptionKwh || 0);
    byMonth[key].gridImport += Number(r.gridImportKwh || 0);
    byMonth[key].gridExport += Number(r.gridExportKwh || 0);
  });

  return Object.values(byMonth)
    .sort((a, b) => a.rawMonth.localeCompare(b.rawMonth))
    .map((m) => ({
      ...m,
      surplus: Math.max(0, m.generation - m.consumption),
    }));
}

export function formatMonthlyTrendsFromApi(monthlyTrends = []) {
  if (!Array.isArray(monthlyTrends)) return [];
  return [...monthlyTrends]
    .sort((a, b) => String(a.month || '').localeCompare(String(b.month || '')))
    .map((row) => {
      const generation = Number(row.total_generation ?? row.totalGeneration ?? 0);
      const consumption = Number(row.total_consumption ?? row.totalConsumption ?? 0);
      const gridImport = Number(row.total_grid_import ?? row.totalGridImport ?? 0);
      const gridExport = Number(row.total_grid_export ?? row.totalGridExport ?? 0);
      return {
        rawMonth: row.month,
        month: formatMonthLabel(row.month),
        generation,
        consumption,
        gridImport,
        gridExport,
        surplus: Math.max(0, generation - consumption),
      };
    });
}
