import { useState, useMemo, useCallback } from 'react';
import { FileSpreadsheet, Download, FileText } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import DataTable from '../../components/tables/DataTable';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { exportToCSV, exportToPDF } from '../../utils/exportUtils';
import {
  estimateCo2AvoidedKg,
  formatNumber,
  formatMonthLabel,
  buildMonthlyReadingSeries,
} from '../../utils/formatters';

const REPORT_TYPES = [
  'Monthly generation report',
  'Monthly consumption report',
  'Installation summary',
  'Reading approval report',
  'Community participation report',
  'Environmental impact report',
];

const REPORTING_PERIODS = [
  'Current Month',
  'Last 3 Months',
  'Last 6 Months',
  'All Recorded Periods',
];

export default function ReportsPage() {
  const { usersList } = useAuth();
  const { installations, readings, readingReviews, emissionFactors, showToast } = useAppData();

  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [period, setPeriod] = useState(REPORTING_PERIODS[3]);
  const [generatedAt, setGeneratedAt] = useState(() => new Date().toLocaleTimeString());

  const activeFactor = emissionFactors[0]?.factorValue ?? null;

  const getUserName = useCallback(
    (id) => usersList.find((u) => u.userId === id)?.fullName || `User #${id}`,
    [usersList]
  );
  const getInstallationName = useCallback(
    (id) =>
      id
        ? installations.find((i) => i.installationId === id)?.installationName || `Installation #${id}`
        : 'Member Utility Meter',
    [installations]
  );

  const liveMonthlySeries = useMemo(() => {
    const base = buildMonthlyReadingSeries(readings);
    const metaByMonth = {};
    readings.forEach((r) => {
      const key = r.periodStart ? String(r.periodStart).slice(0, 7) : null;
      if (!key) return;
      if (!metaByMonth[key]) {
        metaByMonth[key] = { prosumers: new Set(), members: new Set(), approvedCount: 0 };
      }
      if (r.readingSource === 'INSTALLATION') metaByMonth[key].prosumers.add(r.userId);
      else metaByMonth[key].members.add(r.userId);
      if (r.status === 'APPROVED') metaByMonth[key].approvedCount += 1;
    });
    return base.map((m) => ({
      ...m,
      fullMonth: formatMonthLabel(m.rawMonth),
      prosumers: metaByMonth[m.rawMonth]?.prosumers.size ?? 0,
      members: metaByMonth[m.rawMonth]?.members.size ?? 0,
      approvedReadings: metaByMonth[m.rawMonth]?.approvedCount ?? 0,
    }));
  }, [readings]);

  const reportPayload = useMemo(() => {
    const periodSlice =
      period.includes('Current Month')
        ? liveMonthlySeries.slice(-1)
        : period.includes('3 Months')
          ? liveMonthlySeries.slice(-3)
          : period.includes('6 Months')
            ? liveMonthlySeries.slice(-6)
            : liveMonthlySeries;

    if (reportType === 'Monthly generation report') {
      const headers = ['Month', 'Solar Generation (kWh)', 'Active Prosumers', 'Approved Readings'];
      const rows = periodSlice.map((m) => [m.fullMonth, m.generation, m.prosumers, m.approvedReadings]);
      const total = periodSlice.reduce((s, m) => s + m.generation, 0);
      return { headers, rows, summary: [['Total Generation', `${formatNumber(total)} kWh`], ['Months', periodSlice.length]] };
    }

    if (reportType === 'Monthly consumption report') {
      const headers = ['Month', 'Community Consumption (kWh)', 'Participating Members', 'Generation Balance (kWh)'];
      const rows = periodSlice.map((m) => [m.fullMonth, m.consumption, m.members, m.generation - m.consumption]);
      const total = periodSlice.reduce((s, m) => s + m.consumption, 0);
      return { headers, rows, summary: [['Total Consumption', `${formatNumber(total)} kWh`]] };
    }

    if (reportType === 'Installation summary') {
      const headers = ['ID', 'Installation Name', 'Owner', 'Type', 'Capacity (kW)', 'Location', 'Status'];
      const rows = installations.map((i) => [
        i.installationId,
        i.installationName,
        getUserName(i.userId),
        i.installationType,
        i.capacityKw,
        i.location,
        i.installationStatus,
      ]);
      const totalKw = installations.reduce((s, i) => s + i.capacityKw, 0);
      return { headers, rows, summary: [['Installations', installations.length], ['Total Capacity', `${totalKw.toFixed(1)} kW`]] };
    }

    if (reportType === 'Reading approval report') {
      const headers = ['Reading ID', 'User', 'Source', 'Asset', 'Period', 'Gen (kWh)', 'Cons (kWh)', 'Status', 'Reviewer'];
      const rows = readings.map((r) => {
        const rev = readingReviews.find((rv) => rv.readingId === r.readingId);
        const reviewerName = rev ? getUserName(rev.coordinatorId) : 'PENDING';
        return [
          r.readingId,
          getUserName(r.userId),
          r.readingSource,
          getInstallationName(r.installationId),
          `${r.periodStart} to ${r.periodEnd}`,
          r.generationKwh ?? 0,
          r.consumptionKwh ?? 0,
          r.status,
          reviewerName,
        ];
      });
      return {
        headers,
        rows,
        summary: [
          ['Total Readings', readings.length],
          ['APPROVED', readings.filter((r) => r.status === 'APPROVED').length],
          ['PENDING', readings.filter((r) => r.status === 'PENDING').length],
        ],
      };
    }

    if (reportType === 'Community participation report') {
      const headers = ['Month', 'Active Prosumers', 'Participating Members', 'Total Active Users'];
      const rows = periodSlice.map((m) => [m.fullMonth, m.prosumers, m.members, m.prosumers + m.members]);
      return {
        headers,
        rows,
        summary: [['Registered Directory Users', usersList.length]],
      };
    }

    const headers = ['Month', 'Solar Generation (kWh)', 'Est. CO2e Avoided (kg)', 'Est. Renewable Ratio (%)'];
    const rows = periodSlice.map((m) => [
      m.fullMonth,
      m.generation,
      activeFactor !== null ? Math.round(estimateCo2AvoidedKg(m.generation, activeFactor)) : 'Factor Not Configured',
      `${Math.min(100, Math.round((m.generation / Math.max(1, m.consumption)) * 100))}%`,
    ]);
    const totalCo2 =
      activeFactor !== null
        ? periodSlice.reduce((s, m) => s + estimateCo2AvoidedKg(m.generation, activeFactor), 0)
        : null;
    return {
      headers,
      rows,
      summary: [
        [
          'Est. Total CO2e Avoided',
          totalCo2 !== null ? `${formatNumber(totalCo2, 0)} kg` : 'Unavailable (No emission factor configured)',
        ],
      ],
    };
  }, [reportType, period, liveMonthlySeries, installations, readings, readingReviews, usersList, activeFactor, getUserName, getInstallationName]);

  const tableColumns = reportPayload.headers.map((h, idx) => ({
    key: `col-${idx}`,
    header: h,
    render: (row) => row[idx],
  }));

  const tableData = reportPayload.rows.map((r, i) => ({ ...r, _rowId: i }));

  const safeSlug = reportType.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const handleDownloadCSV = () => {
    exportToCSV(`sunshare-${safeSlug}.csv`, reportPayload.headers, reportPayload.rows);
    showToast(`Exported ${reportType} as CSV.`);
  };

  const handleDownloadPDF = () => {
    exportToPDF({
      title: reportType,
      subtitle: period,
      filename: `sunshare-${safeSlug}.pdf`,
      headers: reportPayload.headers,
      rows: reportPayload.rows,
      summaryPairs: reportPayload.summary,
    });
    showToast(`Exported ${reportType} as PDF.`);
  };

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Cooperative Reports</h1>
          <p className="page-subtitle">
            Generate structured `sunshare_db` summaries and export them in CSV or PDF format.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="form-grid" style={{ alignItems: 'end' }}>
          <FormInput
            label="Select Report Type"
            name="reportType"
            type="select"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            options={REPORT_TYPES}
          />
          <FormInput
            label="Select Reporting Period"
            name="period"
            type="select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={REPORTING_PERIODS}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setGeneratedAt(new Date().toLocaleTimeString());
              showToast(`Generated "${reportType}" for ${period}.`);
            }}
          >
            <FileSpreadsheet size={16} /> Generate Report
          </button>
          <button type="button" className="btn btn-outline" onClick={handleDownloadCSV}>
            <Download size={16} /> Download CSV
          </button>
          <button type="button" className="btn btn-outline" onClick={handleDownloadPDF}>
            <FileText size={16} /> Download PDF
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">{reportType}</h3>
            <p className="card-subtitle">
              Period: {period} • Preview updated at {generatedAt}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {reportPayload.summary.map(([k, v]) => (
              <span key={k} className="status-badge badge-success">
                {k}: {v}
              </span>
            ))}
          </div>
        </div>

        <DataTable columns={tableColumns} data={tableData} rowKey="_rowId" />
      </div>
    </div>
  );
}
