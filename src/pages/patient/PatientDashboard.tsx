import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Clock,
  FileUp,
  PlusCircle,
  ArrowRight,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { LoadingSkeleton, StatusBadge, EmptyState } from '../../components/SharedUI';

export function PatientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { t } = getTranslator(user?.preferredLanguage);

  useEffect(() => {
    apiRequest('/api/patient/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || { totalRecords: 0, completedSessions: 0, pendingSessions: 0, uploadedDocuments: 0 };

  return (
    <PatientLayout>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t('welcomeBack')}, {user?.fullName || 'Patient'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {t('dashboardSubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => navigate('/patient/consent')}
              className="px-4 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('startNewCase')}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
        )}

        {/* KPI Cards */}
        {loading ? (
          <LoadingSkeleton rows={2} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">{t('totalRecords')}</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{stats.totalRecords}</p>
              <p className="text-xs text-slate-500 mt-1">All intake case sessions</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">{t('completedSessions')}</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{stats.completedSessions}</p>
              <p className="text-xs text-slate-500 mt-1">Submitted or doctor approved</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">{t('pendingSessions')}</span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{stats.pendingSessions}</p>
              <p className="text-xs text-slate-500 mt-1">In progress or needs correction</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">{t('uploadedDocs')}</span>
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                  <FileUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{stats.uploadedDocuments}</p>
              <p className="text-xs text-slate-500 mt-1">Prescriptions &amp; lab reports</p>
            </div>
          </div>
        )}

        {/* Two Column Lower Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Medical Records */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Recent Medical Records &amp; Case Progress</h2>
              <Link to="/patient/records" className="text-xs font-semibold text-[#0B5ED7] hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <LoadingSkeleton rows={3} />
            ) : !data?.recentSessions?.length ? (
              <EmptyState
                title="No case sessions yet"
                description="Start your first guided AI case-taking session to organize your symptoms for the doctor."
                action={
                  <button
                    onClick={() => navigate('/patient/new-case')}
                    className="px-4 py-2 rounded-xl bg-[#0B5ED7] text-white text-xs font-semibold"
                  >
                    Start Case-Taking
                  </button>
                }
              />
            ) : (
              <div className="space-y-3">
                {data.recentSessions.map((s: any) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl border border-slate-200/80 hover:border-blue-200 bg-slate-50/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-semibold text-[#0B5ED7]">{s.session_code}</span>
                        <StatusBadge status={s.summary_status || s.status} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                        {s.chief_complaint || 'New Intake Session'}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="w-32 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0D9488] rounded-full"
                            style={{ width: `${s.progress_percent || 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">{s.progress_percent || 0}% complete</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {['draft', 'in_progress', 'correction_required'].includes(s.status) && (
                        <button
                          onClick={() => navigate(`/patient/case-taking?sessionId=${s.id}`)}
                          className="px-3 py-1.5 rounded-lg bg-[#0B5ED7] text-white text-xs font-semibold hover:bg-blue-700 transition"
                        >
                          Resume
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/patient/clinical-summary?sessionId=${s.id}`)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                      >
                        Summary
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Activity & Document Status */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-3">Consent &amp; Activity</h2>
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-teal-900">
                    Consent Status: {data?.latestConsent?.status === 'accepted' ? 'Accepted' : 'Pending / Required'}
                  </p>
                  <p className="text-teal-700 mt-0.5">
                    {data?.latestConsent
                      ? `Recorded on ${new Date(data.latestConsent.consented_at).toLocaleDateString()}`
                      : 'Please review consent before starting.'}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2.5">
                <Link
                  to="/patient/ayush-assessment"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition text-xs font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#0D9488]" /> Complete AYUSH Assessment
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/patient/documents"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition text-xs font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <FileUp className="w-4 h-4 text-[#0B5ED7]" /> Upload Medical Reports
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-900">Uploaded Document Status</h2>
                <Link to="/patient/documents" className="text-xs font-semibold text-[#0B5ED7] hover:underline">
                  Manage
                </Link>
              </div>
              {!data?.recentDocuments?.length ? (
                <p className="text-xs text-slate-500">No documents uploaded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentDocuments.map((doc: any) => (
                    <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{doc.original_name}</p>
                        <p className="text-[11px] text-slate-500">{doc.category}</p>
                      </div>
                      <StatusBadge status={doc.extraction_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
