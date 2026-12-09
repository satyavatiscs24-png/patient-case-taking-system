import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, CheckCircle2, ArrowRight } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';

const LANGUAGES = [
  { name: 'English', native: 'English', desc: 'Default clinical terminology & UI' },
  { name: 'Hindi', native: 'हिन्दी', desc: 'भारतीय भाषा समर्थन' },
  { name: 'Telugu', native: 'తెలుగు', desc: 'తెలుగు భాషా మద్దతు' },
  { name: 'Tamil', native: 'தமிழ்', desc: 'தமிழ் மொழி ஆதரவு' },
  { name: 'Kannada', native: 'ಕನ್ನಡ', desc: 'ಕನ್ನಡ ಭಾಷಾ ಬೆಂಬಲ' },
];

export function LanguagePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(user?.preferredLanguage || 'English');
  const [saving, setSaving] = useState(false);
  const { t } = getTranslator(selected);

  const handleSelectLanguage = async (langName: string) => {
    setSelected(langName);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: langName }),
      });
      await refreshUser();
    } catch {}
  };

  const handleContinue = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: selected }),
      });
      await refreshUser();
      showToast(`Language set to ${selected}`, 'success');
      navigate('/patient/consent');
    } catch (err: any) {
      showToast(err.message || 'Could not save language', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PatientLayout>
      <div className="max-w-2xl mx-auto py-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{t('selectLangTitle')}</h1>
              <p className="text-sm text-slate-500">{t('selectLangSub')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            {LANGUAGES.map((lang) => {
              const active = selected === lang.name;
              return (
                <button
                  key={lang.name}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.name)}
                  className={`text-left p-4 rounded-xl border-2 transition flex items-start justify-between ${
                    active
                      ? 'border-[#0B5ED7] bg-blue-50/50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{lang.name}</p>
                    <p className="text-base font-medium text-[#0D9488] mt-0.5">{lang.native}</p>
                    <p className="text-xs text-slate-500 mt-1">{lang.desc}</p>
                  </div>
                  {active && <CheckCircle2 className="w-5 h-5 text-[#0B5ED7] shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={handleContinue}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-60"
            >
              <span>{saving ? 'Saving...' : t('continueConsent')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
