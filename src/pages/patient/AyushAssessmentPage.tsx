import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Leaf, Save, ArrowRight } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { LoadingSkeleton } from '../../components/SharedUI';

export function AyushAssessmentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { t } = getTranslator(user?.preferredLanguage);

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [prakriti, setPrakriti] = useState('');
  const [vikriti, setVikriti] = useState('');
  const [agni, setAgni] = useState('');
  const [koshtha, setKoshtha] = useState('');
  const [ahara, setAhara] = useState('');
  const [vihara, setVihara] = useState('');
  const [bala, setBala] = useState('');
  const [satva, setSatva] = useState('');
  const [satmya, setSatmya] = useState('');
  const [desha, setDesha] = useState('');
  const [notes, setNotes] = useState('');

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
        if (bundle.ayush) {
          setPrakriti(bundle.ayush.prakriti || '');
          setVikriti(bundle.ayush.vikriti || '');
          setAgni(bundle.ayush.agni || '');
          setKoshtha(bundle.ayush.koshtha || '');
          setAhara(bundle.ayush.ahara || '');
          setVihara(bundle.ayush.vihara || '');
          setNotes(bundle.ayush.notes || '');
          const dp = bundle.ayush.dashavidha_pariksha_json
            ? JSON.parse(bundle.ayush.dashavidha_pariksha_json)
            : {};
          setBala(dp.bala || '');
          setSatva(dp.satva || '');
          setSatmya(dp.satmya || '');
          setDesha(dp.desha || '');
        }
      } catch (err: any) {
        showToast(err.message || 'Could not load AYUSH assessment', 'error');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId) {
      showToast('Please start a case-taking session first.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/api/patient/sessions/${sessionId}/ayush`, {
        method: 'POST',
        body: JSON.stringify({
          prakriti,
          vikriti,
          agni,
          koshtha,
          ahara,
          vihara,
          dashavidhaPariksha: { bala, satva, satmya, desha },
          notes,
        }),
      });
      showToast('AYUSH assessment saved to your case record', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save AYUSH assessment', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PatientLayout>
        <LoadingSkeleton rows={4} />
      </PatientLayout>
    );
  }

  return (
    <PatientLayout>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{t('ayushTitle')}</h1>
                <p className="text-sm text-slate-500">
                  Record Prakriti, Vikriti, Agni, Koshtha, Ahara, Vihara, and Dashavidha Pariksha details.
                </p>
              </div>
            </div>
            {sessionId && (
              <button
                type="button"
                onClick={() => navigate(`/patient/clinical-summary?sessionId=${sessionId}`)}
                className="px-4 py-2 rounded-xl bg-blue-50 text-[#0B5ED7] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-100"
              >
                <span>Clinical Summary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prakriti (Body Constitution)</label>
                <select
                  value={prakriti}
                  onChange={(e) => setPrakriti(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Select Prakriti...</option>
                  <option value="Vata">Vata</option>
                  <option value="Pitta">Pitta</option>
                  <option value="Kapha">Kapha</option>
                  <option value="Vata-Pitta">Vata-Pitta</option>
                  <option value="Pitta-Kapha">Pitta-Kapha</option>
                  <option value="Vata-Kapha">Vata-Kapha</option>
                  <option value="Sama (Tridoshaja)">Sama (Tridoshaja)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vikriti (Current Imbalance)</label>
                <input
                  type="text"
                  value={vikriti}
                  onChange={(e) => setVikriti(e.target.value)}
                  placeholder="e.g. Kapha-Vata Vriddhi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Agni (Digestive Fire)</label>
                <select
                  value={agni}
                  onChange={(e) => setAgni(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Select Agni...</option>
                  <option value="Samagni (Balanced)">Samagni (Balanced)</option>
                  <option value="Mandagni (Weakened)">Mandagni (Weakened)</option>
                  <option value="Tikshnagni (Sharp/Hyper)">Tikshnagni (Sharp/Hyper)</option>
                  <option value="Vishamagni (Irregular)">Vishamagni (Irregular)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Koshtha (Bowel Tendency)</label>
                <div className="flex gap-2 pt-1">
                  {['Mridu', 'Madhyama', 'Krura'].map((k) => (
                    <label
                      key={k}
                      className={`flex-1 text-center py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        koshtha === k
                          ? 'border-[#0D9488] bg-teal-50 text-teal-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="koshtha"
                        value={k}
                        checked={koshtha === k}
                        onChange={(e) => setKoshtha(e.target.value)}
                        className="sr-only"
                      />
                      {k}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ahara (Dietary Habits)</label>
                <textarea
                  rows={2}
                  value={ahara}
                  onChange={(e) => setAhara(e.target.value)}
                  placeholder="Describe meal timings, warm/cold food preference, appetite..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vihara (Lifestyle &amp; Routine)</label>
                <textarea
                  rows={2}
                  value={vihara}
                  onChange={(e) => setVihara(e.target.value)}
                  placeholder="Describe sleep schedule, physical activity, stress levels..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Dashavidha Pariksha Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bala (Strength)</label>
                  <select
                    value={bala}
                    onChange={(e) => setBala(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="">Select...</option>
                    <option value="Pravara">Pravara (High)</option>
                    <option value="Madhyama">Madhyama (Moderate)</option>
                    <option value="Avara">Avara (Low)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satva (Mental Strength)</label>
                  <select
                    value={satva}
                    onChange={(e) => setSatva(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="">Select...</option>
                    <option value="Pravara">Pravara</option>
                    <option value="Madhyama">Madhyama</option>
                    <option value="Avara">Avara</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satmya (Adaptability)</label>
                  <input
                    type="text"
                    value={satmya}
                    onChange={(e) => setSatmya(e.target.value)}
                    placeholder="e.g. Madhyama"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Desha (Habitat)</label>
                  <input
                    type="text"
                    value={desha}
                    onChange={(e) => setDesha(e.target.value)}
                    placeholder="e.g. Sadharana / Anupa"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Additional AYUSH Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any herbal remedies or seasonal sensitivities..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || !sessionId}
                className="px-6 py-2.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save AYUSH Assessment'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </PatientLayout>
  );
}
