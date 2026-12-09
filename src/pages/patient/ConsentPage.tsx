import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, FileCheck2, AlertOctagon, ArrowRight } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { StatusBadge } from '../../components/SharedUI';

export function ConsentPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { t } = getTranslator(user?.preferredLanguage);

  const [decision, setDecision] = useState<'accepted' | 'declined' | null>(null);
  const [existingConsent, setExistingConsent] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/api/patient/consent')
      .then((res) => {
        if (res.consent) {
          setExistingConsent(res.consent);
          setDecision(res.consent.status);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveAndContinue = async () => {
    if (!decision) {
      showToast('Please select Accept or Decline consent before continuing.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest('/api/patient/consent', {
        method: 'POST',
        body: JSON.stringify({
          status: decision,
          language: user?.preferredLanguage || 'English',
        }),
      });
      setExistingConsent(res.consent);

      if (decision === 'declined') {
        showToast('Consent declined. Case-taking cannot proceed without consent.', 'warning');
        return;
      }

      showToast('Consent recorded. Starting new case-taking setup.', 'success');
      navigate('/patient/new-case');
    } catch (err: any) {
      showToast(err.message || 'Failed to record consent', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PatientLayout>
      <div className="max-w-3xl mx-auto py-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{t('consentTitle')}</h1>
                <p className="text-sm text-slate-500">
                  {t('consentLangLabel')}: <span className="font-medium text-slate-700">{user?.preferredLanguage || 'English'}</span>
                </p>
              </div>
            </div>
            {existingConsent && (
              <div className="text-right">
                <StatusBadge status={existingConsent.status} />
                <p className="text-[11px] text-slate-400 mt-1">
                  {new Date(existingConsent.consented_at).toLocaleString()}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-2xl p-5 border border-slate-200/70">
            <div>
              <h2 className="font-semibold text-slate-900">{t('consent1Title')}</h2>
              <p className="text-slate-600 mt-0.5">{t('consent1Body')}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{t('consent2Title')}</h2>
              <p className="text-slate-600 mt-0.5">{t('consent2Body')}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{t('consent3Title')}</h2>
              <p className="text-slate-600 mt-0.5">{t('consent3Body')}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{t('consent4Title')}</h2>
              <p className="text-slate-600 mt-0.5">{t('consent4Body')}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{t('consent5Title')}</h2>
              <p className="text-slate-600 mt-0.5">{t('consent5Body')}</p>
            </div>
          </div>

          {decision === 'declined' && (
            <div className="mt-5 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800">
              <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Case-Taking Stopped</p>
                <p className="text-xs mt-0.5">
                  Because consent was declined, we cannot collect or process your medical intake. You may return to your dashboard or accept consent above if you wish to proceed.
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDecision('accepted')}
              className={`p-4 rounded-xl border-2 text-left transition flex items-center gap-3 ${
                decision === 'accepted'
                  ? 'border-emerald-600 bg-emerald-50/70'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <FileCheck2 className={`w-5 h-5 ${decision === 'accepted' ? 'text-emerald-600' : 'text-slate-400'}`} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('acceptConsent')}</p>
                <p className="text-xs text-slate-500">{t('acceptConsentSub')}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDecision('declined')}
              className={`p-4 rounded-xl border-2 text-left transition flex items-center gap-3 ${
                decision === 'declined'
                  ? 'border-red-600 bg-red-50/70'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <AlertOctagon className={`w-5 h-5 ${decision === 'declined' ? 'text-red-600' : 'text-slate-400'}`} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{t('declineConsent')}</p>
                <p className="text-xs text-slate-500">{t('declineConsentSub')}</p>
              </div>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/patient/dashboard')}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              {t('backDashboard')}
            </button>
            <button
              type="button"
              onClick={handleSaveAndContinue}
              disabled={saving || !decision}
              className="px-6 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-50"
            >
              <span>{saving ? 'Recording...' : t('continueBtn')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
