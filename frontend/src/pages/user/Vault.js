import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../api/services';
import UserLayout from '../../components/layouts/UserLayout';
import {
  Spinner,
  Alert,
  EmptyState,
  Modal,
  formatBytes,
  formatDate,
} from '../../components/common/UI';

export default function Vault() {
  const { vaultMode } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [noteForm, setNoteForm] = useState({
    title: '',
    description: '',
    content: '',
    category: 'note',
  });
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    category: 'document',
    file: null,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userAPI.getVault();
      setItems(res.data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vault');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createNote = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await userAPI.createNote(noteForm);
      setSuccess('Entry created');
      setNoteOpen(false);
      setNoteForm({ title: '', description: '', content: '', category: 'note' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create entry');
    } finally {
      setSaving(false);
    }
  };

  const uploadFile = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) {
      setError('Please select a file');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', uploadForm.file);
      fd.append('title', uploadForm.title || uploadForm.file.name);
      fd.append('description', uploadForm.description);
      fd.append('category', uploadForm.category);
      await userAPI.uploadFile(fd);
      setSuccess('File uploaded');
      setUploadOpen(false);
      setUploadForm({ title: '', description: '', category: 'document', file: null });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this item permanently?')) return;
    try {
      await userAPI.deleteItem(id);
      setSuccess('Item deleted');
      setViewItem(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const downloadItem = async (item) => {
    try {
      const res = await userAPI.downloadFile(item._id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = item.originalName || 'download';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Download failed');
    }
  };

  const openView = async (item) => {
    try {
      const res = await userAPI.getItem(item._id);
      setViewItem(res.data.item);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open item');
    }
  };

  return (
    <UserLayout>
      <div className="page-header">
        <div>
          <h2>My Vault</h2>
          <p>
            {vaultMode === 'decoy'
              ? 'Decoy vault — non-sensitive dummy data'
              : 'Real vault — confidential encrypted data'}
          </p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-outline" onClick={() => setNoteOpen(true)}>
            Add Note
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
            Upload File
          </button>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <div className="center-pad"><Spinner /></div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Vault is empty"
          message="Upload confidential documents or create encrypted notes."
          action={
            <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
              Upload File
            </button>
          }
        />
      ) : (
        <div className="vault-grid">
          {items.map((item) => (
            <article key={item._id} className="vault-card">
              <div className="vault-card-top">
                <span className="chip">{item.category}</span>
                {item.hasFile && <span className="chip muted-chip">File</span>}
              </div>
              <h3>{item.title}</h3>
              <p>{item.description || 'No description'}</p>
              <div className="vault-meta">
                <span>{formatDate(item.createdAt)}</span>
                {item.hasFile && <span>{formatBytes(item.fileSize)}</span>}
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn-sm btn-outline" onClick={() => openView(item)}>
                  View
                </button>
                {item.hasFile && (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => downloadItem(item)}>
                    Download
                  </button>
                )}
                <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteItem(item._id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={noteOpen}
        title="Create Vault Entry"
        onClose={() => setNoteOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setNoteOpen(false)}>Cancel</button>
            <button type="submit" form="note-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="note-form" onSubmit={createNote} className="auth-form">
          <label className="form-label">Title</label>
          <input className="form-input" value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} required />
          <label className="form-label">Category</label>
          <select className="form-input" value={noteForm.category} onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}>
            <option value="note">Note</option>
            <option value="credential">Credential</option>
            <option value="document">Document</option>
            <option value="other">Other</option>
          </select>
          <label className="form-label">Description</label>
          <input className="form-input" value={noteForm.description} onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })} />
          <label className="form-label">Content</label>
          <textarea className="form-input" rows={5} value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} />
        </form>
      </Modal>

      <Modal
        open={uploadOpen}
        title="Upload Document"
        onClose={() => setUploadOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setUploadOpen(false)}>Cancel</button>
            <button type="submit" form="upload-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Uploading...' : 'Upload'}
            </button>
          </>
        }
      >
        <form id="upload-form" onSubmit={uploadFile} className="auth-form">
          <label className="form-label">File</label>
          <input
            type="file"
            className="form-input"
            onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
            required
          />
          <label className="form-label">Title</label>
          <input className="form-input" value={uploadForm.title} onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="Optional — defaults to filename" />
          <label className="form-label">Description</label>
          <input className="form-input" value={uploadForm.description} onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })} />
          <label className="form-label">Category</label>
          <select className="form-input" value={uploadForm.category} onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}>
            <option value="document">Document</option>
            <option value="note">Note</option>
            <option value="credential">Credential</option>
            <option value="other">Other</option>
          </select>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewItem)}
        title={viewItem?.title || 'Item'}
        onClose={() => setViewItem(null)}
        footer={
          <>
            {viewItem?.hasFile && (
              <button type="button" className="btn btn-outline" onClick={() => downloadItem(viewItem)}>Download</button>
            )}
            <button type="button" className="btn btn-danger" onClick={() => deleteItem(viewItem._id)}>Delete</button>
            <button type="button" className="btn btn-ghost" onClick={() => setViewItem(null)}>Close</button>
          </>
        }
      >
        {viewItem && (
          <div className="item-detail">
            <p><strong>Category:</strong> {viewItem.category}</p>
            <p><strong>Description:</strong> {viewItem.description || '—'}</p>
            {viewItem.hasFile && (
              <p><strong>File:</strong> {viewItem.originalName} ({formatBytes(viewItem.fileSize)})</p>
            )}
            {viewItem.content && (
              <>
                <strong>Content</strong>
                <pre className="content-box">{viewItem.content}</pre>
              </>
            )}
            <p className="muted">Created {formatDate(viewItem.createdAt)}</p>
          </div>
        )}
      </Modal>
    </UserLayout>
  );
}
