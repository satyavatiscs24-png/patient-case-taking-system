import React from 'react';
import { Activity, AlertTriangle, FileX2, Globe } from 'lucide-react';

export function MedicalLogo({ subtitle = 'SIH 26047' }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B5ED7] to-[#0D9488] flex items-center justify-center text-white shadow-sm">
        <Activity className="w-5 h-5" />
      </div>
      <div>
        <div className="text-sm font-bold text-[#0F172A] leading-tight">MedCase AI</div>
        <div className="text-[11px] font-medium text-[#0D9488] leading-tight">{subtitle}</div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || 'draft').toLowerCase();
  let cls = 'bg-slate-100 text-slate-700 border-slate-200';
  if (s.includes('approved') || s.includes('accepted') || s.includes('resolved') || s.includes('ready')) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (s.includes('pending') || s.includes('submitted') || s.includes('under_review') || s.includes('in_progress') || s.includes('generated') || s.includes('queued')) {
    cls = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (s.includes('correction') || s.includes('moderate') || s.includes('acknowledged') || s.includes('sample')) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (s.includes('reject') || s.includes('declined') || s.includes('critical') || s.includes('high') || s.includes('active')) {
    cls = 'bg-red-50 text-red-700 border-red-200';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${cls}`}>
      {String(status || 'Draft').replace(/_/g, ' ')}
    </span>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 bg-slate-200/70 rounded-xl" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center shadow-sm">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <FileX2 className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#0B5ED7]'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-600 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0B5ED7] hover:bg-blue-700'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export const SUPPORTED_LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada'];

export function LanguageSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (lang: string) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/70 px-2.5 py-1.5 rounded-xl transition">
      <Globe className="w-4 h-4 text-[#0B5ED7]" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Select Language"
        className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
    </div>
  );
}
