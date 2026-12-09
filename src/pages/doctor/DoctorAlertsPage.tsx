import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, CheckCircle2, Eye } from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorAlertsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/doctor/alerts');
      setAlerts(res.alerts || []);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const updateStatus = async (alertId: number, alertStatus: string) => {
    try {
      await apiRequest(`/api/doctor/alerts/${alertId}`, {
        method: 'PUT',
        body: JSON.stringify({ alertStatus }),
      });
      showToast(`Alert marked as ${alertStatus}`, 'success');
      loadAlerts();
    } catch (err: any) {
      showToast(err.message || 'Could not update alert', 'error');
    }
  };

  return (
    <DoctorLayout>
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Red-Flag Priority Alerts</h1>
            <p className="text-sm text-slate-500">
              Triage dashboard for automated symptom warnings. Demo-seeded alerts are clearly labeled.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : alerts.length === 0 ? (
          <EmptyState title="No red-flag alerts" description="All patient cases are currently clear of critical triage warnings." />
        ) : (
          <div className="space-y-3">
            {alerts.map((a) => (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{a.patient_name}</span>
                    <span className="text-xs font-mono text-[#0B5ED7]">{a.patient_code}</span>
                    <StatusBadge status={a.severity} />
                    <StatusBadge status={a.alert_status} />
                    {a.is_demo_alert ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                        Demo Seed Alert
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-semibold text-red-700">{a.alert_category}</p>
                  <p className="text-sm text-slate-700">{a.description}</p>
                  <p className="text-xs text-slate-500">
                    Assigned: {a.assigned_staff} • Detected: {new Date(a.detected_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => navigate(`/doctor/review/${a.session_id}`)}
                    className="px-3.5 py-2 rounded-xl bg-blue-50 text-[#0B5ED7] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-100"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Patient Case
                  </button>
                  {a.alert_status !== 'reviewed' && a.alert_status !== 'resolved' && (
                    <button
                      onClick={() => updateStatus(a.id, 'reviewed')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Reviewed
                    </button>
                  )}
                  <select
                    value={a.alert_status}
                    onChange={(e) => updateStatus(a.id, e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="acknowledged">Acknowledged</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
