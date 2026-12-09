import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FileText, PlayCircle } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function RecordsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = getTranslator(user?.preferredLanguage);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    apiRequest('/api/patient/sessions')
      .then((res) => setSessions(res.sessions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = sessions.filter((s) => {
    const matchesSearch =
      !search ||
      s.session_code.toLowerCase().includes(search.toLowerCase()) ||
      (s.chief_complaint || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      s.status === statusFilter ||
      (s.summary_status || '').toLowerCase().includes(statusFilter.toLowerCase());
    return matchesSearch && matchesStatus;
  });

  return (
    <PatientLayout>
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t('recordsTitle')}</h1>
            <p className="text-sm text-slate-500">Search and review your previous case-taking sessions and doctor approvals.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID or symptom..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="correction_required">Correction Required</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching records found"
            description="Try clearing your search filter or start a new case-taking session."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Case ID</th>
                    <th className="px-5 py-3.5">Chief Complaint</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Session Status</th>
                    <th className="px-5 py-3.5">Doctor Review</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0B5ED7]">{s.session_code}</td>
                      <td className="px-5 py-3.5 text-slate-900 font-medium max-w-xs truncate">
                        {s.chief_complaint || 'Intake Session'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(s.started_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={s.status} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={s.summary_status || 'Draft'} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {['draft', 'in_progress', 'correction_required'].includes(s.status) && (
                          <button
                            onClick={() => navigate(`/patient/case-taking?sessionId=${s.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B5ED7] text-xs font-semibold hover:bg-blue-100"
                          >
                            <PlayCircle className="w-3.5 h-3.5" /> Resume
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/patient/clinical-summary?sessionId=${s.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                        >
                          <FileText className="w-3.5 h-3.5" /> View Summary
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PatientLayout>
  );
}
