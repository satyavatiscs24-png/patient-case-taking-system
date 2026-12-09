import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, ArrowRight } from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { apiRequest } from '../../lib/api';
import { EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorReviewsQueuePage() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/doctor/reviews')
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DoctorLayout>
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Clinical Review Queue</h1>
            <p className="text-sm text-slate-500">Verify AI-organized patient summaries, edit findings, or request corrections.</p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : reviews.length === 0 ? (
          <EmptyState title="No cases in queue" description="Submitted patient cases will appear here for review." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Case ID</th>
                    <th className="px-5 py-3.5">Patient</th>
                    <th className="px-5 py-3.5">Chief Complaint</th>
                    <th className="px-5 py-3.5">Summary Status</th>
                    <th className="px-5 py-3.5">Lock State</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0B5ED7]">{r.session_code}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{r.patient_name}</p>
                        <p className="text-xs text-slate-500">{r.patient_code} • {r.age || '—'}y, {r.gender || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700 max-w-xs truncate">
                        {r.chief_complaint || 'Intake Session'}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={r.summary_status || r.status} /></td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {r.is_locked ? 'Locked (Verified)' : 'Editable'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => navigate(`/doctor/review/${r.id}`)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold transition"
                        >
                          <span>Open Review</span>
                          <ArrowRight className="w-3.5 h-3.5" />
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
    </DoctorLayout>
  );
}
