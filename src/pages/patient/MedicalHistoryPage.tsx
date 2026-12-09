import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ClipboardList, Save } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { LoadingSkeleton } from '../../components/SharedUI';

export function MedicalHistoryPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    chief_complaint: '',
    present_illness: '',
    duration: '',
    severity: '',
    previous_illnesses: '',
    surgical_history: '',
    current_medications: '',
    drug_allergies: '',
    family_history: '',
    personal_history: '',
  });

  useEffect(() => {
    const init = async () => {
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
        setSessionId(Number(sid));
        const bundle = await apiRequest(`/api/patient/sessions/${sid}`);
        if (bundle.history) {
          setForm({
            chief_complaint: bundle.history.chief_complaint || '',
            present_illness: bundle.history.present_illness || '',
            duration: bundle.history.duration || '',
            severity: bundle.history.severity || '',
            previous_illnesses: bundle.history.previous_illnesses || '',
            surgical_history: bundle.history.surgical_history || '',
            current_medications: bundle.history.current_medications || '',
            drug_allergies: bundle.history.drug_allergies || '',
            family_history: bundle.history.family_history || '',
            personal_history: bundle.history.personal_history || '',
          });
        }
      } catch (err: any) {
        showToast(err.message || 'Could not load medical history', 'error');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId) return;
    setSaving(true);
    try {
      await apiRequest(`/api/patient/sessions/${sessionId}/history`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      showToast('Medical history updated successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save medical history', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PatientLayout>
        <LoadingSkeleton rows={5} />
      </PatientLayout>
    );
  }

  return (
    <PatientLayout>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Structured Medical History</h1>
                <p className="text-sm text-slate-500">Review or directly edit your clinical intake fields.</p>
              </div>
            </div>
            {sessionId && (
              <button
                type="button"
                onClick={() => navigate(`/patient/clinical-summary?sessionId=${sessionId}`)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                View Summary
              </button>
            )}
          </div>

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'chief_complaint', label: 'Chief Complaint' },
              { key: 'duration', label: 'Duration of Symptoms' },
              { key: 'severity', label: 'Severity (1-10)' },
              { key: 'drug_allergies', label: 'Drug & Allergy History' },
              { key: 'present_illness', label: 'Present Illness', full: true },
              { key: 'previous_illnesses', label: 'Previous Illnesses' },
              { key: 'surgical_history', label: 'Surgical History' },
              { key: 'current_medications', label: 'Current Medications' },
              { key: 'family_history', label: 'Family History' },
              { key: 'personal_history', label: 'Personal & Lifestyle History', full: true },
            ].map((field) => (
              <div key={field.key} className={field.full ? 'md:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{field.label}</label>
                <textarea
                  rows={field.full ? 3 : 2}
                  value={(form as any)[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
                />
              </div>
            ))}
            <div className="md:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving || !sessionId}
                className="px-6 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Medical History'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </PatientLayout>
  );
}
