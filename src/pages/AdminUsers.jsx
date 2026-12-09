import { useState } from 'react';
import { api } from '../services/api';
import { useAsync } from '../utils/useAsync';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../config';
import { Alert, PageHeader, Spinner } from '../components/common';

const EMPTY = { name: '', username: '', password: '', role: 'reviewer' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.listUsers());
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const u = await api.createUser(form);
      setForm(EMPTY);
      setMsg({ type: 'success', text: `Account "${u.username}" created.` });
      reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const update = async (u, patch) => {
    setMsg(null);
    try {
      await api.updateUser(u.id, patch);
      reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="page">
      <PageHeader title="User Management" subtitle="Control who can access protected functions such as review and evaluation." />
      {msg && <Alert type={msg.type}>{msg.text}</Alert>}
      <div className="grid-2 grid-2--wide-left">
        <section className="card">
          <h3>Accounts</h3>
          {loading && <Spinner />}
          {error && <Alert onRetry={reload}>{error.message}</Alert>}
          {data && (
            <div className="table-wrap">
              <table className="table table--stack">
                <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {data.map((u) => (
                    <tr key={u.id} className={u.active ? '' : 'row--muted'}>
                      <td data-label="Name" className="cell-title">{u.name}</td>
                      <td data-label="Username">{u.username}</td>
                      <td data-label="Role">
                        <select aria-label={`Role for ${u.username}`} value={u.role} disabled={u.id === me.id} onChange={(e) => update(u, { role: e.target.value })}>
                          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                      <td data-label="Status">{u.active ? 'Active' : 'Deactivated'}</td>
                      <td className="cell-actions">
                        {u.id !== me.id && (
                          <button className="btn btn--ghost btn--sm" onClick={() => update(u, { active: !u.active })}>
                            {u.active ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form className="card" onSubmit={create}>
          <h3>Add account</h3>
          <label className="field"><span>Full name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>Username</span><input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="off" /></label>
          <label className="field"><span>Temporary password</span><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></label>
          <label className="field">
            <span>Role</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <button className="btn btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        </form>
      </div>
    </div>
  );
}
