import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, ClipboardCheck } from 'lucide-react';
import { DoctorLayout } from '../../layouts/DoctorLayout';
import { apiRequest } from '../../lib/api';
import { EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

export function DoctorPatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const load = async (q = '') => {
    setLoading(true);
    try {
      const res = await apiRequest(`/api/doctor/patients?q=${encodeURIComponent(q)}`);
      setPatients(res.patients || []);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(query);
  };

  return (
    <DoctorLayout>
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Patient Directory</h1>
            <p className="text-sm text-slate-500">Search registered patients, view medical history, or start clinical review.</p>
          </div>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, ID, or email..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0B5ED7] text-white text-xs font-semibold hover:bg-blue-700"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : patients.length === 0 ? (
          <EmptyState title="No patients found" description="Try another search query." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Patient</th>
                    <th className="px-5 py-3.5">Age / Gender</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Last Visit</th>
                    <th className="px-5 py-3.5">Case Status</th>
                    <th className="px-5 py-3.5">Review Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{p.full_name}</p>
                        <p className="text-xs font-mono text-[#0B5ED7]">{p.patient_code}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {p.age || '—'} yrs • {p.gender || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <p>{p.mobile || '—'}</p>
                        <p className="text-slate-400">{p.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {p.last_visit ? new Date(p.last_visit).toLocaleDateString() : 'No visits'}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={p.latest_case_status || 'none'} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={p.latest_review_status || 'pending'} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => navigate(`/doctor/patients/${p.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                        {p.latest_session_id && (
                          <button
                            onClick={() => navigate(`/doctor/review/${p.latest_session_id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B5ED7] text-xs font-semibold hover:bg-blue-100"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" /> Review
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
