import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Printer, Download, Send, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function ClinicalSummaryPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      let sid = searchParams.get('sessionId');
      if (!sid) {
        const list = await apiRequest('/api/patient/sessions');
        if (list.sessions?.length > 0) sid = String(list.sessions[0].id);
      }
      if (!sid) {
        setLoading(false);
        return;
      }
      let data = await apiRequest(`/api/patient/sessions/${sid}`);
      if (!data.summary) {
        await apiRequest(`/api/patient/sessions/${sid}/generate-summary`, { method: 'POST' });
        data = await apiRequest(`/api/patient/sessions/${sid}`);
      }
      setBundle(data);
    } catch (err: any) {
      showToast(err.message || 'Could not load clinical summary', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchParams.get('sessionId')]);

  const handleSubmitToDoctor = async () => {
    if (!bundle?.session?.id) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/patient/sessions/${bundle.session.id}/submit`, { method: 'POST' });
      showToast('Case submitted! It is now in the Doctor Review Queue.', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  if (loading) {
    return (
      <PatientLayout>
        <LoadingSkeleton rows={6} />
      </PatientLayout>
    );
  }

  if (!bundle) {
    return (
      <PatientLayout>
        <div className="bg-white rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-600">No case session found. Start a new case-taking session first.</p>
          <button
            onClick={() => navigate('/patient/new-case')}
            className="mt-4 px-4 py-2 rounded-xl bg-[#0B5ED7] text-white text-xs font-semibold"
          >
            Start New Case
          </button>
        </div>
      </PatientLayout>
    );
  }

  const summaryData = bundle.summary?.summary_json ? JSON.parse(bundle.summary.summary_json) : {};
  const summaryStatus = bundle.summary?.status || 'Draft';

  return (
    <PatientLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Action Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold text-[#0B5ED7]">{bundle.session.session_code}</span>
            <StatusBadge status={summaryStatus} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
            {summaryStatus !== 'Approved' && summaryStatus !== 'Pending Doctor Review' && (
              <button
                onClick={handleSubmitToDoctor}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Submit for Doctor Review'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Printable Clinical Summary */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-sm print-container space-y-6">
          <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Clinical Case Summary</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Patient Case-Taking System (SIH 26047) • Session {bundle.session.session_code}
              </p>
            </div>
            <StatusBadge status={summaryStatus} />
          </div>

          {/* AI Disclaimer */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Verification Notice:</strong>{' '}
              {bundle.summary?.ai_generated_notice ||
                'This summary was organized with AI assistance and requires qualified doctor verification before clinical use.'}
            </span>
          </div>

          {summaryStatus === 'Approved' && bundle.reviews?.length > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Verified &amp; Approved by {bundle.reviews[0].doctor_name} ({bundle.reviews[0].registration_no})
                </p>
                <p className="mt-0.5">
                  Reviewed at {new Date(bundle.reviews[0].reviewed_at).toLocaleString()} — {bundle.reviews[0].comments}
                </p>
              </div>
            </div>
          )}

          {/* 1. Demographics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/70 text-xs">
            <div><span className="text-slate-500 block">Patient Name</span><strong className="text-slate-900">{summaryData.patientDetails?.name}</strong></div>
            <div><span className="text-slate-500 block">Patient ID</span><strong className="text-slate-900 font-mono">{summaryData.patientDetails?.patientCode}</strong></div>
            <div><span className="text-slate-500 block">Age / Gender</span><strong className="text-slate-900">{summaryData.patientDetails?.age} / {summaryData.patientDetails?.gender}</strong></div>
            <div><span className="text-slate-500 block">Blood Group</span><strong className="text-slate-900">{summaryData.patientDetails?.bloodGroup}</strong></div>
            <div><span className="text-slate-500 block">ABHA Number</span><strong className="text-slate-900 font-mono">{summaryData.patientDetails?.abhaNumber}</strong></div>
            <div><span className="text-slate-500 block">Language</span><strong className="text-slate-900">{bundle.session.language}</strong></div>
          </div>

          {/* Sections 2-11 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {[
              { title: '2. Chief Complaints', val: summaryData.chiefComplaints },
              { title: '3. Present Illness', val: summaryData.presentIllness },
              { title: '4. Past Medical History', val: summaryData.pastMedicalHistory },
              { title: '5. Surgical History', val: summaryData.surgicalHistory },
              { title: '6. Drug & Allergy History', val: summaryData.drugAllergyHistory },
              { title: '7. Family History', val: summaryData.familyHistory },
              { title: '8. Personal History', val: summaryData.personalHistory },
              { title: '9. Review of Systems', val: summaryData.reviewOfSystems },
              { title: '10. AYUSH Assessment', val: summaryData.ayushAssessment },
              { title: '11. Extracted Medical Documents', val: summaryData.extractedDocuments },
            ].map((sec) => (
              <div key={sec.title} className="p-4 rounded-xl border border-slate-200/80 bg-white">
                <h2 className="text-xs font-bold text-[#0B5ED7] uppercase tracking-wider mb-1.5">{sec.title}</h2>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{sec.val || 'Not recorded'}</p>
              </div>
            ))}
          </div>

          {/* 12. Red-Flag Alerts */}
          <div className="p-4 rounded-xl border border-red-200 bg-red-50/60">
            <h2 className="text-xs font-bold text-red-700 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <ShieldAlert className="w-4 h-4" /> 12. Potential Red-Flag Alerts
            </h2>
            {summaryData.redFlagAlerts?.length > 0 ? (
              <ul className="list-disc list-inside text-xs text-red-800 space-y-1">
                {summaryData.redFlagAlerts.map((alert: string, idx: number) => (
                  <li key={idx}>{alert}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-600">No red-flag symptoms detected in this intake.</p>
            )}
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
