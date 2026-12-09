import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bot,
  Send,
  Mic,
  MicOff,
  CheckCircle2,
  Circle,
  Edit3,
  Save,
  ArrowRight,
  FileText,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

interface ChatMsg {
  id: string;
  sender: 'ai' | 'patient';
  text: string;
  sectionKey?: string;
  responseId?: number;
}

export function AiCaseTakingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { t, speechLang } = getTranslator(user?.preferredLanguage);

  const [bundle, setBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [pendingFollowUp, setPendingFollowUp] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadSession = async () => {
    setLoading(true);
    try {
      let sid = searchParams.get('sessionId');
      if (!sid) {
        const list = await apiRequest('/api/patient/sessions');
        if (list.sessions?.length > 0) {
          sid = String(list.sessions[0].id);
        } else {
          navigate('/patient/new-case');
          return;
        }
      }
      const data = await apiRequest(`/api/patient/sessions/${sid}`);
      setBundle(data);

      const sections = data.sections || [];
      const curIdx = sections.findIndex((s: any) => s.key === data.session.current_section);
      const resolvedIdx = curIdx >= 0 ? curIdx : Math.min(data.responses?.length || 0, sections.length - 1);
      setActiveSectionIdx(resolvedIdx);

      // Build conversation log from saved responses + current prompt
      const built: ChatMsg[] = [
        {
          id: 'welcome',
          sender: 'ai',
          text: `Hello ${data.patient.full_name}. I am your intake assistant. I will guide you through structured questions to organize your health story for the doctor. (I organize information only and do not diagnose or prescribe.)`,
        },
      ];

      (data.responses || []).forEach((r: any) => {
        built.push({ id: `q-${r.id}`, sender: 'ai', text: r.question_text, sectionKey: r.section });
        built.push({ id: `a-${r.id}`, sender: 'patient', text: r.answer_text, sectionKey: r.section, responseId: r.id });
      });

      const currentSec = sections[resolvedIdx];
      if (currentSec && data.session.current_section !== 'completed') {
        built.push({ id: `cur-${currentSec.key}`, sender: 'ai', text: currentSec.prompt, sectionKey: currentSec.key });
      }
      setMessages(built);
    } catch (err: any) {
      showToast(err.message || 'Failed to load intake session', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, [searchParams.get('sessionId'), user?.preferredLanguage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sections = bundle?.sections || [];
  const currentSection = sections[activeSectionIdx];
  const completedKeys = new Set((bundle?.responses || []).map((r: any) => r.section));

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || !bundle || !currentSection) return;

    const answer = input.trim();
    const questionText = pendingFollowUp || currentSection.prompt;
    const isFollowUp = Boolean(pendingFollowUp);

    setMessages((prev) => [...prev, { id: `p-${Date.now()}`, sender: 'patient', text: answer }]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest(`/api/patient/sessions/${bundle.session.id}/ai-chat`, {
        method: 'POST',
        body: JSON.stringify({
          sectionKey: currentSection.key,
          questionText,
          answerText: answer,
          isFollowUp,
          language: user?.preferredLanguage || bundle.session.language,
        }),
      });

      if (res.detectedFlags?.length > 0) {
        showToast('Red-flag symptom noted for priority doctor review.', 'warning');
      }

      const newMsgs: ChatMsg[] = [
        { id: `ack-${Date.now()}`, sender: 'ai', text: res.acknowledgement },
      ];

      if (res.followUpQuestion) {
        setPendingFollowUp(res.followUpQuestion);
        newMsgs.push({
          id: `fu-${Date.now()}`,
          sender: 'ai',
          text: res.followUpQuestion,
          sectionKey: currentSection.key,
        });
      } else {
        setPendingFollowUp(null);
        if (res.nextSection) {
          const nextIdx = sections.findIndex((s: any) => s.key === res.nextSection.key);
          if (nextIdx >= 0) setActiveSectionIdx(nextIdx);
          newMsgs.push({
            id: `next-${Date.now()}`,
            sender: 'ai',
            text: res.nextSection.prompt,
            sectionKey: res.nextSection.key,
          });
        } else {
          newMsgs.push({
            id: `done-${Date.now()}`,
            sender: 'ai',
            text: 'All 11 clinical intake sections are complete! You can now upload medical documents, complete the AYUSH assessment, or generate your Clinical Summary.',
          });
        }
      }

      setMessages((prev) => [...prev, ...newMsgs]);
      const refreshed = await apiRequest(`/api/patient/sessions/${bundle.session.id}`);
      setBundle(refreshed);
    } catch (err: any) {
      showToast(err.message || 'Failed to save response', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleNextSection = () => {
    if (activeSectionIdx + 1 < sections.length) {
      const next = sections[activeSectionIdx + 1];
      setActiveSectionIdx(activeSectionIdx + 1);
      setPendingFollowUp(null);
      setMessages((prev) => [
        ...prev,
        { id: `nav-${Date.now()}`, sender: 'ai', text: next.prompt, sectionKey: next.key },
      ]);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice input is not supported in this browser. Please type your response.', 'warning');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      showToast('Could not capture voice input. Please try again.', 'error');
    };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.start();
  };

  const handleSaveEdit = async (responseId: number) => {
    if (!editText.trim()) return;
    try {
      await apiRequest(`/api/patient/sessions/${bundle.session.id}/ai-response/${responseId}`, {
        method: 'PUT',
        body: JSON.stringify({ answerText: editText }),
      });
      setMessages((prev) =>
        prev.map((m) => (m.responseId === responseId ? { ...m, text: editText } : m))
      );
      setEditingId(null);
      showToast('Response updated', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update response', 'error');
    }
  };

  const handleGenerateAndViewSummary = async () => {
    if (!bundle) return;
    try {
      await apiRequest(`/api/patient/sessions/${bundle.session.id}/generate-summary`, {
        method: 'POST',
      });
      showToast('Clinical summary generated!', 'success');
      navigate(`/patient/clinical-summary?sessionId=${bundle.session.id}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate summary', 'error');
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Section: Progress & Sections */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#0B5ED7]">{bundle?.session?.session_code}</span>
              <StatusBadge status={bundle?.session?.status} />
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-2">{t('caseProgress')}</h2>
            <div className="mt-3">
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <span>{t('completion')}</span>
                <span>{bundle?.session?.progress_percent || 0}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0D9488] transition-all duration-300"
                  style={{ width: `${bundle?.session?.progress_percent || 0}%` }}
                />
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1">
              <p><span className="font-semibold text-slate-800">Patient:</span> {bundle?.patient?.full_name}</p>
              <p><span className="font-semibold text-slate-800">Age/Gender:</span> {bundle?.patient?.age || '—'} / {bundle?.patient?.gender || '—'}</p>
              <p><span className="font-semibold text-slate-800">Language:</span> {bundle?.session?.language}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">{t('intakeSections')}</h3>
            <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
              {sections.map((sec: any, idx: number) => {
                const isDone = completedKeys.has(sec.key);
                const isCurrent = idx === activeSectionIdx;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => {
                      setActiveSectionIdx(idx);
                      setPendingFollowUp(null);
                      setMessages((prev) => [
                        ...prev,
                        { id: `jump-${Date.now()}`, sender: 'ai', text: sec.prompt, sectionKey: sec.key },
                      ]);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition ${
                      isCurrent
                        ? 'bg-blue-50 text-[#0B5ED7] font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#0B5ED7]' : 'text-slate-300'}`} />
                    )}
                    <span className="truncate">{sec.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2">
            <button
              type="button"
              onClick={() => navigate(`/patient/documents?sessionId=${bundle?.session?.id}`)}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-xs font-semibold text-slate-700 transition"
            >
              + Upload Medical Documents
            </button>
            <button
              type="button"
              onClick={() => navigate(`/patient/ayush-assessment?sessionId=${bundle?.session?.id}`)}
              className="w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-xs font-semibold text-teal-800 transition"
            >
              + Complete AYUSH Assessment
            </button>
            <button
              type="button"
              onClick={handleGenerateAndViewSummary}
              className="w-full py-2.5 px-3 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t('generateSummary')}</span>
            </button>
          </div>
        </div>

        {/* Main Section: AI Chat */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col h-[78vh] min-h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B5ED7] to-[#0D9488] text-white flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900">{t('aiChatTitle')}</h1>
                <p className="text-[11px] text-slate-500">
                  Current: <span className="font-semibold text-[#0B5ED7]">{currentSection?.label || 'Completed'}</span>
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
              <Info className="w-3.5 h-3.5" />
              <span>
                {bundle?.aiMode === 'live_api'
                  ? 'Live AI Mode'
                  : 'Sample Conversation Fallback (Demo AI)'}
              </span>
            </div>
          </div>

          {bundle?.alerts?.length > 0 && (
            <div className="mx-5 mt-3 p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                <strong>Red-Flag Alert Detected:</strong> {bundle.alerts[0].description}
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.sender === 'patient'
                      ? 'bg-[#0B5ED7] text-white rounded-br-xs'
                      : 'bg-slate-100 text-slate-800 rounded-bl-xs'
                  }`}
                >
                  {editingId === msg.responseId ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full p-2 rounded-lg text-slate-900 text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="text-xs underline text-blue-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(msg.responseId!)}
                          className="px-2.5 py-1 rounded bg-white text-[#0B5ED7] text-xs font-semibold"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p>{msg.text}</p>
                      {msg.sender === 'patient' && msg.responseId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(msg.responseId!);
                            setEditText(msg.text);
                          }}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-blue-100 hover:text-white"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl space-y-2.5">
            {currentSection?.helperTip && (
              <p className="text-[11px] text-slate-500 px-1">Tip: {currentSection.helperTip}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice Input"
                className={`p-2.5 rounded-xl border transition shrink-0 ${
                  listening
                    ? 'bg-red-50 border-red-300 text-red-600 animate-pulse'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('aiChatPlaceholder')}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{t('sendBtn')}</span>
              </button>
              <button
                type="button"
                onClick={handleNextSection}
                className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition"
              >
                <span>{t('nextBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>{t('aiDisclaimer')}</span>
              <button
                type="button"
                onClick={() => showToast('Session progress is automatically saved.', 'success')}
                className="inline-flex items-center gap-1 text-[#0D9488] font-semibold hover:underline"
              >
                <Save className="w-3 h-3" /> {t('progressSaved')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </PatientLayout>
  );
}
