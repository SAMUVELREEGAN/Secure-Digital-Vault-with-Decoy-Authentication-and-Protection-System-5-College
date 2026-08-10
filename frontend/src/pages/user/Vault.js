import React, { useEffect, useState, useCallback } from 'react';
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

function isImageType(type = '') {
  return type.startsWith('image/');
}

function isPdfType(type = '') {
  return type === 'application/pdf' || type.includes('pdf');
}

function isTextType(type = '', name = '') {
  if (type.startsWith('text/')) return true;
  return /\.(txt|md|csv|json|log)$/i.test(name);
}

function FilePreviewBody({ item, previewUrl, previewText, previewLoading, onDownload }) {
  if (!item) return null;

  if (previewLoading) {
    return (
      <div className="file-preview">
        <div className="center-pad"><Spinner /></div>
      </div>
    );
  }

  if (previewText) {
    return (
      <div className="file-preview">
        <pre className="text-preview">{previewText}</pre>
      </div>
    );
  }

  if (previewUrl && isImageType(item.fileType)) {
    return (
      <div className="file-preview">
        <img src={previewUrl} alt={item.originalName || item.title} />
      </div>
    );
  }

  if (previewUrl && isPdfType(item.fileType)) {
    return (
      <div className="file-preview">
        <iframe title={item.originalName || 'Document preview'} src={previewUrl} />
      </div>
    );
  }

  return (
    <div className="file-preview">
      <div className="file-preview-fallback">
        <p className="file-name">{item.originalName || 'Document ready'}</p>
        <p>
          {previewUrl
            ? 'Inline preview is not supported for this file type. You can still download it.'
            : 'Preview could not be loaded. Try downloading the file instead.'}
        </p>
        <div className="btn-row" style={{ justifyContent: 'center', marginTop: '1rem' }}>
          <button type="button" className="btn btn-primary" onClick={() => onDownload(item)}>
            Download Document
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Vault() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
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

  const clearPreviewMedia = useCallback(() => {
    setPreviewUrl((prev) => {
      if (prev) window.URL.revokeObjectURL(prev);
      return '';
    });
    setPreviewText('');
    setPreviewLoading(false);
  }, []);

  const closeView = useCallback(() => {
    setViewItem(null);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewItem(null);
    clearPreviewMedia();
  }, [clearPreviewMedia]);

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

  useEffect(() => () => {
    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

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
      closeView();
      closePreview();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const downloadItem = async (item) => {
    try {
      const res = await userAPI.downloadFile(item._id);
      const blob = new Blob([res.data], { type: item.fileType || res.data.type || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.originalName || 'download';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Download failed');
    }
  };

  const loadFilePreview = async (item) => {
    clearPreviewMedia();
    setPreviewLoading(true);
    try {
      const fileRes = await userAPI.downloadFile(item._id);
      const type = item.fileType || fileRes.data.type || 'application/octet-stream';
      const blob = new Blob([fileRes.data], { type });

      if (isTextType(type, item.originalName || '')) {
        const text = await blob.text();
        setPreviewText(text);
      } else {
        setPreviewUrl(window.URL.createObjectURL(blob));
      }
    } catch {
      setError('Preview failed. You can still download the file.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const openView = async (item) => {
    setError('');
    try {
      const res = await userAPI.getItem(item._id);
      setViewItem(res.data.item);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open item');
    }
  };

  const openPreview = async (item) => {
    setError('');
    try {
      const res = await userAPI.getItem(item._id);
      const fullItem = res.data.item;
      if (!fullItem?.hasFile) {
        setError('No uploaded document to preview for this entry.');
        return;
      }
      setPreviewItem(fullItem);
      await loadFilePreview(fullItem);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open preview');
    }
  };

  return (
    <UserLayout>
      <div className="page-header">
        <div>
          <h2>My Vault</h2>
          <p>Encrypted notes and documents — private to your session.</p>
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
          {items.map((item, index) => (
            <article
              key={item._id}
              className={`vault-card stagger-${(index % 6) + 1}`}
            >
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
                  <>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => openPreview(item)}>
                      Preview
                    </button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => downloadItem(item)}>
                      Download
                    </button>
                  </>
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
        size="lg"
        onClose={closeView}
        footer={
          <>
            {viewItem?.hasFile && (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    closeView();
                    openPreview(viewItem);
                  }}
                >
                  Preview
                </button>
                <button type="button" className="btn btn-outline" onClick={() => downloadItem(viewItem)}>
                  Download
                </button>
              </>
            )}
            <button type="button" className="btn btn-danger" onClick={() => deleteItem(viewItem._id)}>Delete</button>
            <button type="button" className="btn btn-ghost" onClick={closeView}>Close</button>
          </>
        }
      >
        {viewItem && (
          <div className="item-detail">
            <div className="detail-grid">
              <div className="detail-field">
                <span>Category</span>
                <strong>{viewItem.category || '—'}</strong>
              </div>
              <div className="detail-field">
                <span>Created</span>
                <strong>{formatDate(viewItem.createdAt)}</strong>
              </div>
              <div className="detail-field full">
                <span>Description</span>
                <strong>{viewItem.description || '—'}</strong>
              </div>
              {viewItem.hasFile && (
                <>
                  <div className="detail-field">
                    <span>Document</span>
                    <strong>{viewItem.originalName || 'Uploaded file'}</strong>
                  </div>
                  <div className="detail-field">
                    <span>Size / Type</span>
                    <strong>
                      {formatBytes(viewItem.fileSize)}
                      {viewItem.fileType ? ` · ${viewItem.fileType}` : ''}
                    </strong>
                  </div>
                </>
              )}
            </div>

            {viewItem.content ? (
              <div>
                <div className="detail-field full" style={{ marginBottom: '0.55rem' }}>
                  <span>Content</span>
                </div>
                <pre className="content-box">{viewItem.content}</pre>
              </div>
            ) : null}

            {!viewItem.content && !viewItem.hasFile && (
              <p className="muted">No additional content stored for this entry.</p>
            )}

            {viewItem.hasFile && (
              <p className="muted">Use Preview to open the uploaded document, or Download to save it.</p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(previewItem)}
        title={`Preview · ${previewItem?.originalName || previewItem?.title || 'Document'}`}
        size="lg"
        onClose={closePreview}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => downloadItem(previewItem)}>
              Download
            </button>
            <button type="button" className="btn btn-ghost" onClick={closePreview}>Close</button>
          </>
        }
      >
        {previewItem && (
          <div className="item-detail">
            <div className="detail-grid">
              <div className="detail-field">
                <span>File name</span>
                <strong>{previewItem.originalName || '—'}</strong>
              </div>
              <div className="detail-field">
                <span>Size / Type</span>
                <strong>
                  {formatBytes(previewItem.fileSize)}
                  {previewItem.fileType ? ` · ${previewItem.fileType}` : ''}
                </strong>
              </div>
            </div>
            <FilePreviewBody
              item={previewItem}
              previewUrl={previewUrl}
              previewText={previewText}
              previewLoading={previewLoading}
              onDownload={downloadItem}
            />
          </div>
        )}
      </Modal>
    </UserLayout>
  );
}
