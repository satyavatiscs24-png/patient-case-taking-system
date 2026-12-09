import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquarePlus, ShieldAlert, ArrowRight, UserCheck } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';

export function NewCasePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { t } = getTranslator(user?.preferredLanguage);

  const [consent, setConsent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [age, setAge] = useState(user?.profile?.age ? String(user.profile.age) : '');
  const [gender, setGender] = useState(user?.profile?.gender || 'Male');

  useEffect(() => {
    apiRequest('/api/patient/consent')
      .then((res) => setConsent(res.consent))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      if (age || gender) {
        await apiRequest('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({ age, gender }),
        });
      }
      const res = await apiRequest('/api/patient/sessions', {
        method: 'POST',
        body: JSON.stringify({
          language: user?.preferredLanguage || 'English',
          chiefComplaint: chiefComplaint.trim(),
        }),
      });
      showToast(`Intake session ${res.session.session_code} created`, 'success');
      navigate(`/patient/case-taking?sessionId=${res.session.id}`);
    } catch (err: any) {
      showToast(err.message || 'Could not start session', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <PatientLayout>
      <div className="max-w-2xl mx-auto py-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
              <MessageSquarePlus className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{t('newCaseTitle')}</h1>
              <p className="text-sm text-slate-500">{t('newCaseSub')}</p>
            </div>
          </div>

          {!loading && (!consent || consent.status !== 'accepted') ? (
            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-amber-900">Informed Consent Required</h2>
                  <p className="text-xs text-amber-800 mt-1">
                    You must accept the patient consent agreement before starting a new medical case-taking session.
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/patient/consent')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
              >
                Review &amp; Accept Consent
              </button>
            </div>
          ) : (
            <form onSubmit={handleStart} className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-[#0D9488]" />
                <div className="text-xs">
                  <p className="font-semibold text-slate-900">
                    Patient: {user?.fullName} ({user?.profile?.patient_code})
                  </p>
                  <p className="text-slate-500">Language: {user?.preferredLanguage || 'English'} • Consent: Accepted</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 34"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Reason / Chief Complaint (Optional quick start)
                </label>
                <textarea
                  rows={3}
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Fever and dry cough for 3 days..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/patient/dashboard')}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-60"
                >
                  <span>{creating ? 'Starting...' : t('beginAiCase')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PatientLayout>
  );
}
