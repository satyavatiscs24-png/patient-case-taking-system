import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquarePlus,
  FolderHeart,
  FileUp,
  Leaf,
  UserCircle,
  LogOut,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import { getTranslator } from '../lib/i18n';
import { LanguageSelector, MedicalLogo } from '../components/SharedUI';

export function PatientLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { t } = getTranslator(user?.preferredLanguage);

  const navItems = [
    { to: '/patient/dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { to: '/patient/new-case', label: t('navStartCase'), icon: MessageSquarePlus },
    { to: '/patient/records', label: t('navRecords'), icon: FolderHeart },
    { to: '/patient/documents', label: t('navDocuments'), icon: FileUp },
    { to: '/patient/ayush-assessment', label: t('navAyush'), icon: Leaf },
    { to: '/patient/profile', label: t('navProfile'), icon: UserCircle },
  ];

  const handleLanguageChange = async (lang: string) => {
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      await refreshUser();
      showToast(`Language updated to ${lang}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update language', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/patient/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <MedicalLogo subtitle="Patient Portal" />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-[#0B5ED7] shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-3">
            <p className="text-xs font-semibold text-teal-900">{t('patientId')}</p>
            <p className="text-xs text-teal-700 font-mono mt-0.5">
              {user?.profile?.patient_code || 'PAT-2026'}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('navLogout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur-xs border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs text-slate-500 hidden sm:block">{t('portalTitle')}</p>
              <p className="text-sm font-semibold text-slate-900">
                {t('welcome')}, {user?.fullName || 'Patient'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageSelector
              value={user?.preferredLanguage || 'English'}
              onChange={handleLanguageChange}
            />

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 relative transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0D9488]" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#0B5ED7] hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  <div className="py-2.5 text-xs text-slate-600 space-y-2">
                    <div className="p-2 rounded-lg bg-blue-50/60">
                      AI-organized summaries are reviewed by a qualified doctor before finalization.
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50">
                      Check <span className="font-medium">My Medical Records</span> for doctor review updates.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigate('/patient/profile')}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 transition"
            >
              <div className="w-7 h-7 rounded-lg bg-[#0B5ED7] text-white text-xs font-bold flex items-center justify-center">
                {(user?.fullName || 'P').charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-medium text-slate-800 hidden sm:inline">
                {user?.fullName?.split(' ')[0]}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
