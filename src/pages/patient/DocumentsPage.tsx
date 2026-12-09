import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileUp, Eye, Trash2, Save, FileText, Info, X } from 'lucide-react';
import { PatientLayout } from '../../layouts/PatientLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, getToken } from '../../lib/api';
import { getTranslator } from '../../lib/i18n';
import { ConfirmDialog, EmptyState, LoadingSkeleton, StatusBadge } from '../../components/SharedUI';

const CATEGORIES = [
  'Prescription',
  'Laboratory Report',
  'Discharge Summary',
  'Other Medical Document',
];

export function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { t } = getTranslator(user?.preferredLanguage);
  const sessionId = searchParams.get('sessionId');

  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [editOcrText, setEditOcrText] = useState('');
  const [editDocDate, setEditDocDate] = useState('');

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/patient/documents');
      setDocuments(res.documents || []);
    } catch (err: any) {
      showToast(err.message || 'Failed to load documents', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please select a PDF, JPG, or PNG file.', 'warning');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('category', category);
      if (sessionId) formData.append('sessionId', sessionId);

      const res = await fetch('/api/patient/documents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      showToast('Document uploaded & OCR processed (Sample Fallback)', 'success');
      setSelectedFile(null);
      await loadDocs();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const openPreview = (doc: any) => {
    setPreviewDoc(doc);
    setEditOcrText(doc.extracted_text || '');
    setEditDocDate(doc.document_date || '');
  };

  const handleSaveOcr = async () => {
    if (!previewDoc) return;
    try {
      await apiRequest(`/api/patient/documents/${previewDoc.id}/ocr`, {
        method: 'PUT',
        body: JSON.stringify({
          extractedText: editOcrText,
          documentDate: editDocDate,
        }),
      });
      showToast('Extracted details updated', 'success');
      setPreviewDoc(null);
      loadDocs();
    } catch (err: any) {
      showToast(err.message || 'Failed to save OCR edits', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/patient/documents/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Document deleted', 'info');
      setDeleteTarget(null);
      loadDocs();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete document', 'error');
    }
  };

  return (
    <PatientLayout>
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{t('documentsTitle')}</h1>
              <p className="text-sm text-slate-500">
                Upload prescriptions, lab reports, or discharge summaries (PDF, JPG, PNG up to 10MB).
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
              <Info className="w-3.5 h-3.5" />
              <span>Demo OCR Fallback Active</span>
            </div>
          </div>

          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select File (PDF, JPG, PNG)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#0B5ED7] hover:file:bg-blue-100 border border-slate-200 rounded-xl p-1"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                <FileUp className="w-4 h-4" />
                <span>{uploading ? 'Processing...' : 'Upload & Extract'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Document List */}
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : documents.length === 0 ? (
          <EmptyState
            title="No medical documents uploaded"
            description="Upload a prescription, lab report, or discharge summary above to extract and organize details."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Upload Date</th>
                    <th className="px-5 py-3.5">Size</th>
                    <th className="px-5 py-3.5">Extraction</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#0B5ED7] shrink-0" />
                        <span className="truncate max-w-xs">{doc.original_name}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{doc.category}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">
                        {(doc.file_size / 1024).toFixed(1)} KB
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={doc.extraction_status} />
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => openPreview(doc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B5ED7] text-xs font-semibold hover:bg-blue-100"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview / OCR
                        </button>
                        <button
                          onClick={() => setDeleteTarget(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Preview & OCR Edit Modal */}
        {previewDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{previewDoc.original_name}</h2>
                  <p className="text-xs text-slate-500">
                    {previewDoc.category} • {previewDoc.is_demo_fallback ? 'Sample OCR Fallback (Editable)' : 'OCR Extracted'}
                  </p>
                </div>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-100 rounded-xl p-3 flex items-center justify-center min-h-[260px]">
                  {previewDoc.mime_type?.startsWith('image/') ? (
                    <img
                      src={previewDoc.storage_path}
                      alt={previewDoc.original_name}
                      className="max-h-80 rounded-lg object-contain"
                    />
                  ) : (
                    <iframe
                      src={previewDoc.storage_path}
                      title={previewDoc.original_name}
                      className="w-full h-80 rounded-lg bg-white"
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Document Date</label>
                    <input
                      type="date"
                      value={editDocDate}
                      onChange={(e) => setEditDocDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Extracted Text &amp; Medical Details (Editable)
                    </label>
                    <textarea
                      rows={9}
                      value={editOcrText}
                      onChange={(e) => setEditOcrText(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Close
                </button>
                <button
                  onClick={handleSaveOcr}
                  className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[#0B5ED7] hover:bg-blue-700 inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save Extracted Details
                </button>
              </div>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete Medical Document"
          message={`Are you sure you want to permanently delete "${deleteTarget?.original_name}"?`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </PatientLayout>
  );
}
