import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  ClipboardClock,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { apiRequest } from '../../lib/api';
import { LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/doctor/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {
    totalPatients: 0,
    todaysCases: 0,
    pendingReviews: 0,
    approvedSummaries: 0,
    priorityAlerts: 0,
  };

  return (
    <DoctorLayout>
      <div className="space-y-6">
        {/* Top KPI Row (5 cards) */}
        {loading ? (
          <LoadingSkeleton rows={2} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Patients', val: stats.totalPatients, icon: Users, color: 'text-[#0B5ED7] bg-blue-50' },
              { label: "Today's Cases", val: stats.todaysCases, icon: CalendarCheck, color: 'text-indigo-600 bg-indigo-50' },
              { label: 'Pending Reviews', val: stats.pendingReviews, icon: ClipboardClock, color: 'text-amber-600 bg-amber-50' },
              { label: 'Approved Summaries', val: stats.approvedSummaries, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Priority Alerts', val: stats.priorityAlerts, icon: ShieldAlert, color: 'text-red-600 bg-red-50' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${k.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900 mt-2">{k.val}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Main Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Pending Verification Queue */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Pending Verification Queue</h2>
              <Link to="/doctor/reviews" className="text-xs font-semibold text-[#0B5ED7] hover:underline inline-flex items-center gap-1">
                All Reviews <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {!data?.pendingQueue?.length ? (
              <p className="text-xs text-slate-500 py-6 text-center">No cases pending review right now.</p>
            ) : (
              <div className="space-y-3">
                {data.pendingQueue.map((c: any) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-[#0B5ED7]">{c.session_code}</span>
                        <span className="text-xs font-semibold text-slate-900">{c.patient_name}</span>
                        <span className="text-[11px] text-slate-500">({c.age || '—'}y, {c.gender || '—'})</span>
                        <StatusBadge status={c.summary_status} />
                      </div>
                      <p className="text-xs text-slate-600 mt-1 truncate">{c.chief_complaint || 'Submitted intake'}</p>
                    </div>
                    <button
                      onClick={() => navigate(`/doctor/review/${c.id}`)}
                      className="px-3.5 py-2 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold shrink-0 transition"
                    >
                      Start Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Priority Red Flag Alerts */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" /> Priority Red-Flag Alerts
              </h2>
              <Link to="/doctor/alerts" className="text-xs font-semibold text-[#0B5ED7] hover:underline">
                View All
              </Link>
            </div>
            {!data?.activeAlerts?.length ? (
              <p className="text-xs text-slate-500 py-6 text-center">No active alerts.</p>
            ) : (
              <div className="space-y-3">
                {data.activeAlerts.map((a: any) => (
                  <div key={a.id} className="p-3.5 rounded-xl bg-red-50/60 border border-red-200/80 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-red-900">{a.patient_name} ({a.patient_code})</span>
                      <StatusBadge status={a.severity} />
                    </div>
                    <p className="text-xs text-red-800">{a.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-red-700 font-medium">
                        {a.is_demo_alert ? 'Demo Triage Alert' : 'Automated Triage'}
                      </span>
                      <button
                        onClick={() => navigate(`/doctor/review/${a.session_id}`)}
                        className="text-xs font-semibold text-[#0B5ED7] hover:underline"
                      >
                        Inspect Case →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Recent Cases & Review Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3">Recent Patient Cases</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Case</th>
                    <th className="px-3 py-2.5">Patient</th>
                    <th className="px-3 py-2.5">Chief Complaint</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.recentCases || []).map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-bold text-[#0B5ED7]">{c.session_code}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">{c.patient_name}</td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[200px] truncate">{c.chief_complaint || '—'}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={c.summary_status || c.status} /></td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          onClick={() => navigate(`/doctor/review/${c.id}`)}
                          className="text-[#0B5ED7] font-semibold hover:underline"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0D9488]" /> Review Activity
            </h2>
            {!data?.recentActivity?.length ? (
              <p className="text-xs text-slate-500">No review actions recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {data.recentActivity.map((act: any) => (
                  <div key={act.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{act.patient_name} ({act.session_code})</span>
                      <StatusBadge status={act.action} />
                    </div>
                    <p className="text-slate-600 mt-1">{act.comments || 'Reviewed by clinician'}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {act.doctor_name} • {new Date(act.reviewed_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DoctorLayout>
  );
}
