import React, { useEffect, useState, useCallback, useRef } from 'react';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatBytes, formatDate } from '../../components/common/UI';

export default function VaultRecords() {
  const [items, setItems] = useState([]);
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetching = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (fetching.current) return;
    fetching.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await adminAPI.getVaults({
        type: type || undefined,
        search: search || undefined,
      });
      setItems(res.data.items || []);
      setError('');
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Failed to load vault records');
    } finally {
      fetching.current = false;
      if (!silent) setLoading(false);
    }
  }, [type, search]);

  useEffect(() => {
    const t = setTimeout(() => load(), 300);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    const interval = setInterval(() => load(true), 12000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>Vault Records</h2>
          <p>All real and decoy vault entries across users</p>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <div className="toolbar">
        <input
          className="form-input"
          placeholder="Search title or filename..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All vaults</option>
          <option value="real">Real only</option>
          <option value="decoy">Decoy only</option>
        </select>
      </div>

      {loading && items.length === 0 ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>User</th>
                <th>Type</th>
                <th>Category</th>
                <th>File</th>
                <th>Size</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>{item.title}</td>
                  <td>{item.user?.email || '—'}</td>
                  <td>
                    <span className={`chip ${item.isDecoy ? 'chip-warn' : 'chip-ok'}`}>
                      {item.isDecoy ? 'Decoy' : 'Real'}
                    </span>
                  </td>
                  <td>{item.category}</td>
                  <td>{item.originalName || '—'}</td>
                  <td>{item.hasFile ? formatBytes(item.fileSize) : '—'}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={7} className="muted">No vault records</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
