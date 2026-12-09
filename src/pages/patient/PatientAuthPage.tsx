import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, HeartPulse, ShieldCheck, Sparkles, ArrowRight, Stethoscope } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { MedicalLogo } from '../../components/SharedUI';

export function PatientAuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { showToast } = useToast();

  const initialTab = location.pathname.includes('register') ? 'register' : 'login';
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleTabSwitch = (next: 'login' | 'register') => {
    setTab(next);
    setError('');
    navigate(next === 'register' ? '/patient/register' : '/patient/login', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (tab === 'register') {
      if (!fullName.trim()) {
        setError('Full name is required.');
        return;
      }
      if (!mobile.trim() || mobile.trim().length < 10) {
        setError('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login(email, password, 'patient');
        showToast('Welcome back to MedCase AI', 'success');
        navigate('/patient/dashboard');
      } else {
        await register({ fullName, email, mobile, password });
        showToast('Registration successful! Please choose your language.', 'success');
        navigate('/patient/language');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setTab('login');
    setEmail('patient@pcts.demo');
    setPassword('Patient@123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* Left Side */}
        <div className="bg-gradient-to-br from-[#0B5ED7] via-[#0B5ED7] to-[#0D9488] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-xs px-3 py-1.5 rounded-full text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>SIH 26047 • Digital Case-Taking</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
              Patient Case-Taking System
            </h1>
            <p className="text-blue-100 text-base font-medium mt-3">
              &ldquo;Your Health Story, Digitally Organized.&rdquo;
            </p>
            <p className="text-blue-50/90 text-sm mt-4 leading-relaxed">
              Share your symptoms, medical history, prescriptions, and AYUSH wellness details in your preferred language. Our structured intake organizes everything clearly for your doctor&apos;s clinical review.
            </p>
          </div>

          {/* Healthcare Illustration Card */}
          <div className="relative z-10 mt-8 bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <HeartPulse className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">Guided &amp; Multilingual Intake</p>
                <p className="text-xs text-blue-100">English, Hindi, Telugu, Tamil &amp; Kannada</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">Doctor-Verified Summaries</p>
                <p className="text-xs text-blue-100">AI organizes intake; physicians verify &amp; approve</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <MedicalLogo subtitle="Patient Portal" />
            <Link
              to="/doctor/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5ED7] hover:underline"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              Doctor Portal
            </Link>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => handleTabSwitch('login')}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                tab === 'login' ? 'bg-white text-[#0B5ED7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Patient Login
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('register')}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                tab === 'register' ? 'bg-white text-[#0B5ED7] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 focus:border-[#0B5ED7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 focus:border-[#0B5ED7]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@pcts.demo"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 focus:border-[#0B5ED7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 focus:border-[#0B5ED7]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {tab === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 focus:border-[#0B5ED7]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <span>{submitting ? 'Please wait...' : tab === 'login' ? 'Login to Patient Portal' : 'Create Patient Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {tab === 'login' && (
            <div className="mt-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800 block">Demo Patient Account</span>
                patient@pcts.demo / Patient@123
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#0B5ED7] hover:bg-blue-50 transition shrink-0"
              >
                Use Demo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
