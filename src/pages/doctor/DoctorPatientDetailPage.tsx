import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldAlert, User } from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { apiRequest } from '../../lib/api';
import { LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorPatientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest(`/api/doctor/patients/${id}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <DoctorLayout>
        <LoadingSkeleton rows={5} />
      </DoctorLayout>
    );
  }

  if (!data?.patient) {
    return (
      <DoctorLayout>
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-600">Patient not found.</div>
      </DoctorLayout>
    );
  }

  const { patient, sessions, documents, alerts } = data;

  return (
    <DoctorLayout>
      <div className="space-y-6">
        <button
          onClick={() => navigate('/doctor/patients')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Patient Directory
        </button>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{patient.full_name}</h1>
                <p className="text-xs text-slate-500 font-mono">
                  {patient.patient_code} • ABHA: {patient.abha_number || 'Not linked'}
                </p>
              </div>
            </div>
            <StatusBadge status={patient.abha_status} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-100 text-xs">
            <div><span className="text-slate-500 block">Age / Gender</span><strong>{patient.age || '—'} / {patient.gender || '—'}</strong></div>
            <div><span className="text-slate-500 block">Blood Group</span><strong>{patient.blood_group || '—'}</strong></div>
            <div><span className="text-slate-500 block">Mobile</span><strong>{patient.mobile || '—'}</strong></div>
            <div><span className="text-slate-500 block">Email</span><strong>{patient.email}</strong></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3">Case-Taking Sessions</h2>
            <div className="space-y-3">
              {sessions.map((s: any) => (
                <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#0B5ED7]">{s.session_code}</span>
                      <StatusBadge status={s.summary_status || s.status} />
                    </div>
                    <p className="text-xs text-slate-700 mt-1">{s.chief_complaint || 'Intake Session'}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/doctor/review/${s.id}`)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B5ED7] text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    Open Review
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" /> Red-Flag Alerts
              </h2>
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-500">No alerts for this patient.</p>
              ) : (
                <div className="space-y-2">
                  {alerts.map((a: any) => (
                    <div key={a.id} className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                      <div className="flex justify-between font-semibold">
                        <span>{a.alert_category}</span>
                        <StatusBadge status={a.alert_status} />
                      </div>
                      <p className="mt-1">{a.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0B5ED7]" /> Uploaded Documents
              </h2>
              {documents.length === 0 ? (
                <p className="text-xs text-slate-500">No documents uploaded.</p>
              ) : (
                <div className="space-y-2">
                  {documents.map((d: any) => (
                    <div key={d.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-slate-800">{d.original_name}</p>
                        <p className="text-slate-500">{d.category}</p>
                      </div>
                      <StatusBadge status={d.extraction_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DoctorLayout>
  );
}
