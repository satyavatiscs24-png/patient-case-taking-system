import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  RotateCcw,
  XCircle,
  ShieldAlert,
  Lock,
  Send,
  FileText,
  Leaf,
  Info,
} from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { ConfirmDialog, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorReviewScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState('');
  const [editableSummary, setEditableSummary] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'approved' | 'rejected' | null>(null);

  const loadBundle = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/doctor/review/${id}`);
      setBundle(data);
      const parsed = data.summary?.summary_json ? JSON.parse(data.summary.summary_json) : {};
      setEditableSummary(parsed);
    } catch (err: any) {
      showToast(err.message || 'Could not load clinical review', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBundle();
  }, [id]);

  const handleReviewAction = async (action: 'approved' | 'edited' | 'correction_required' | 'rejected') => {
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/doctor/review/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          comments,
          updatedSummary: editableSummary,
        }),
      });
      setBundle(res.bundle);
      setConfirmAction(null);
      const labels: Record<string, string> = {
        approved: 'Summary verified, approved, and locked for HIS transfer.',
        edited: 'Doctor edits saved to clinical summary.',
        correction_required: 'Correction requested from patient.',
        rejected: 'Summary marked as rejected.',
      };
      showToast(labels[action], action === 'approved' ? 'success' : 'info');
    } catch (err: any) {
      showToast(err.message || 'Action failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHisTransfer = async () => {
    try {
      const res = await apiRequest(`/api/doctor/review/${id}/his-transfer`, { method: 'POST' });
      showToast(res.his?.status_message || 'HIS transfer status updated', 'info');
      await loadBundle();
    } catch (err: any) {
      showToast(err.message || 'HIS transfer failed', 'error');
    }
  };

  if (loading) {
    return (
      <DoctorLayout>
        <LoadingSkeleton rows={6} />
      </DoctorLayout>
    );
  }

  if (!bundle) {
    return (
      <DoctorLayout>
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-600">Case not found.</div>
      </DoctorLayout>
    );
  }

  const isLocked = Boolean(bundle.summary?.is_locked);
  const { patient, history, documents, ayush, alerts, reviews, his } = bundle;

  return (
    <DoctorLayout>
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/doctor/reviews')}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  Clinical Review: {patient.full_name}
                </h1>
                <span className="text-xs font-mono font-bold text-[#0B5ED7]">{bundle.session.session_code}</span>
                <StatusBadge status={bundle.summary?.status} />
              </div>
              <p className="text-xs text-slate-500">
                Patient ID: {patient.patient_code} • {patient.age || '—'} yrs, {patient.gender || '—'} • Blood: {patient.blood_group || '—'}
              </p>
            </div>
          </div>

          {isLocked && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Lock className="w-3.5 h-3.5" /> Verified &amp; Locked
            </div>
          )}
        </div>

        {/* Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT PANEL — Patient Information */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                Patient Intake Information
              </h2>

              <div className="space-y-3 text-xs">
                {[
                  { label: 'Chief Complaints', val: history?.chief_complaint },
                  { label: 'Present Illness', val: history?.present_illness },
                  { label: 'Duration & Severity', val: `${history?.duration || '—'} • ${history?.severity || '—'}` },
                  { label: 'Past Medical History', val: history?.previous_illnesses },
                  { label: 'Surgical History', val: history?.surgical_history },
                  { label: 'Current Medications', val: history?.current_medications },
                  { label: 'Drug & Allergy History', val: history?.drug_allergies },
                  { label: 'Family History', val: history?.family_history },
                  { label: 'Personal History', val: history?.personal_history },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="font-semibold text-slate-500 block mb-0.5">{item.label}</span>
                    <p className="text-slate-800 leading-relaxed">{item.val || 'Not reported'}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* AYUSH Assessment */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                <Leaf className="w-4 h-4 text-[#0D9488]" /> AYUSH Assessment
              </h3>
              {ayush ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-teal-50/60"><strong>Prakriti:</strong> {ayush.prakriti || '—'}</div>
                  <div className="p-2.5 rounded-lg bg-teal-50/60"><strong>Vikriti:</strong> {ayush.vikriti || '—'}</div>
                  <div className="p-2.5 rounded-lg bg-teal-50/60"><strong>Agni:</strong> {ayush.agni || '—'}</div>
                  <div className="p-2.5 rounded-lg bg-teal-50/60"><strong>Koshtha:</strong> {ayush.koshtha || '—'}</div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">AYUSH assessment not submitted for this case.</p>
              )}
            </div>

            {/* Uploaded Documents */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-[#0B5ED7]" /> Uploaded Documents &amp; OCR
              </h3>
              {!documents?.length ? (
                <p className="text-xs text-slate-500">No documents uploaded.</p>
              ) : (
                <div className="space-y-2.5">
                  {documents.map((doc: any) => (
                    <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{doc.original_name}</span>
                        <StatusBadge status={doc.extraction_status} />
                      </div>
                      <p className="text-slate-500 mt-0.5">{doc.category}</p>
                      {doc.extracted_text && (
                        <pre className="mt-2 p-2 rounded-lg bg-white border border-slate-200 text-[11px] font-mono whitespace-pre-wrap text-slate-700">
                          {doc.extracted_text}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL — Clinical Review & Editable Summary */}
          <div className="lg:col-span-7 space-y-4">
            {/* Red Flag Alerts */}
            {alerts?.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-bold text-red-800 uppercase flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Red-Flag Alerts ({alerts.length})
                </h3>
                {alerts.map((a: any) => (
                  <div key={a.id} className="text-xs text-red-900 bg-white/70 p-2.5 rounded-xl border border-red-200/60">
                    <strong>{a.alert_category} ({a.severity}):</strong> {a.description}
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    AI-Organized Clinical Summary
                  </h2>
                  <p className="text-[11px] text-amber-700 mt-0.5 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" /> Requires qualified doctor verification. Never auto-approved.
                  </p>
                </div>
                <StatusBadge status={bundle.summary?.status} />
              </div>

              <div className="grid grid-cols-1 gap-3">
                {[
                  { key: 'chiefComplaints', label: 'Chief Complaints' },
                  { key: 'presentIllness', label: 'Present Illness' },
                  { key: 'pastMedicalHistory', label: 'Past Medical History' },
                  { key: 'drugAllergyHistory', label: 'Drug & Allergy History' },
                  { key: 'reviewOfSystems', label: 'Review of Systems' },
                  { key: 'ayushAssessment', label: 'AYUSH Summary' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">{field.label}</label>
                    <textarea
                      rows={2}
                      disabled={isLocked}
                      value={editableSummary[field.key] || ''}
                      onChange={(e) =>
                        setEditableSummary({ ...editableSummary, [field.key]: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 disabled:bg-slate-50 disabled:text-slate-600"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Comments / Clinical Notes
                  </label>
                  <textarea
                    rows={3}
                    disabled={isLocked}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Add clinical verification notes, differential considerations, or correction instructions..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 disabled:bg-slate-50"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              {!isLocked && (
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmAction('approved')}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve Summary
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewAction('edited')}
                    className="px-4 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <Edit3 className="w-4 h-4" /> Save Edits
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReviewAction('correction_required')}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <RotateCcw className="w-4 h-4" /> Request Correction
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmAction('rejected')}
                    className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}

              {/* HIS Transfer Workflow */}
              {bundle.summary?.status === 'Approved' && (
                <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      Hospital Information System (HL7 FHIR R4) Transfer
                    </h3>
                    <StatusBadge status={his?.transfer_status || 'ready'} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {his?.status_message || 'Approved summary packaged as FHIR R4 bundle.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleHisTransfer}
                    className="px-4 py-2 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Trigger HIS Transfer
                  </button>
                </div>
              )}

              {/* Audit Trail */}
              {reviews?.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Verification Audit Log</h3>
                  <div className="space-y-2">
                    {reviews.map((r: any) => (
                      <div key={r.id} className="p-2.5 rounded-xl bg-slate-50 text-xs flex justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-800">{r.doctor_name}</span>{' '}
                          <span className="text-slate-500">({r.action.replace(/_/g, ' ')})</span>
                          {r.comments && <p className="text-slate-600 mt-0.5">{r.comments}</p>}
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {new Date(r.reviewed_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(confirmAction)}
          title={confirmAction === 'approved' ? 'Approve & Lock Clinical Summary?' : 'Reject Clinical Summary?'}
          message={
            confirmAction === 'approved'
              ? 'Approving will record your physician signature and timestamp, lock the summary against further edits, and prepare it for HIS transfer.'
              : 'Are you sure you want to reject this summary?'
          }
          confirmLabel={confirmAction === 'approved' ? 'Approve & Lock' : 'Reject'}
          danger={confirmAction === 'rejected'}
          onConfirm={() => confirmAction && handleReviewAction(confirmAction)}
          onCancel={() => setConfirmAction(null)}
        />
      </div>
    </DoctorLayout>
  );
}
