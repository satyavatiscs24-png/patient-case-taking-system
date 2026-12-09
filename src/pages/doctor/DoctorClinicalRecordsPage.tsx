import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { apiRequest } from '../../lib/api';
import { EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorClinicalRecordsPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/doctor/records')
      .then((res) => setRecords(res.records || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DoctorLayout>
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Clinical Records &amp; HIS Status</h1>
            <p className="text-sm text-slate-500">All generated and doctor-verified clinical summaries across patients.</p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : records.length === 0 ? (
          <EmptyState title="No clinical records" description="Generated summaries will appear here." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Case ID</th>
                    <th className="px-5 py-3.5">Patient</th>
                    <th className="px-5 py-3.5">Summary Status</th>
                    <th className="px-5 py-3.5">HIS Transfer</th>
                    <th className="px-5 py-3.5">Updated</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0B5ED7]">{r.session_code}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{r.patient_name}</p>
                        <p className="text-xs text-slate-500">{r.patient_code}</p>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={r.transfer_status || 'not_configured'} /></td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(r.updated_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => navigate(`/doctor/review/${r.session_id}`)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B5ED7] text-xs font-semibold hover:bg-blue-100"
                        >
                          Open Record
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
