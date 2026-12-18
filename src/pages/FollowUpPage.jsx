import React, { useState, useEffect, useMemo } from 'react';
import { ClipboardList, Plus, Search, X, Loader2, Edit3, Trash2, MessageSquare } from 'lucide-react';
import { followUpsApi, contactsApi } from '../services/api';
import { similarContacts } from '../utils/similarCompanies';

const STAGES = ['Prospecting', 'Interested', 'Offer sent', 'Won', 'Lost'];
const STAGE_COLOR = { Prospecting: '#94a3b8', Interested: '#38bdf8', 'Offer sent': '#f59e0b', Won: '#22c55e', Lost: '#ef4444' };
const isAdminUser = (() => { try { return ['admin', 'super admin'].includes(JSON.parse(localStorage.getItem('citrus_user') || '{}').role); } catch { return false; } })();

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
const EMPTY = { region: '', company: '', commodity: '', blueBook: '', contactName: '', email: '', phone: '', notes: '', comments: '', commentDate: '', stage: 'Prospecting', contactId: '' };

const Label = ({ children }) => (
  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>{children}</label>
);

const FollowUpModal = ({ row, contacts: allContacts, onClose, onSaved }) => {
  const [form, setForm] = useState(row ? { ...EMPTY, ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v ?? ''])) } : EMPTY);
  const [saving, setSaving] = useState(false);
  const [contacts, setContacts] = useState(allContacts || []);
  const similar = !form.contactId ? similarContacts(form, contacts) : [];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Create a Lead from this row's data and link it
  const createLead = async () => {
    if (!form.company.trim()) { alert('Company is required'); return; }
    if (similar.length && !window.confirm(`Similar companies already exist:\n${similar.map(c => `• ${c.name} (${c.type})`).join('\n')}\n\nCreate a NEW lead anyway?`)) return;
    if (!similar.length && !window.confirm(`Create a new Lead "${form.company}" and link it?`)) return;
    try {
      const c = await contactsApi.create({
        name: form.company.trim(), company: form.company.trim(), type: 'Lead',
        email: form.email || undefined, phone: form.phone || undefined,
        commodities: form.commodity ? form.commodity.split(',').map(x => x.trim()).filter(Boolean) : undefined,
      });
      setContacts(prev => [c, ...prev]);
      set('contactId', c.id);
    } catch (e) { alert(e.message || 'Could not create lead'); }
  };

  const save = async () => {
    if (!form.company.trim()) { alert('Company is required'); return; }
    setSaving(true);
    try {
      const saved = row ? await followUpsApi.update(row.id, form) : await followUpsApi.create({ ...form, commentDate: form.commentDate || today() });
      onSaved(saved);
    } catch (e) { alert(e.message || 'Could not save'); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: 640, padding: 0, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-glass-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{row ? 'Edit follow-up' : 'Add follow-up'}</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div><Label>COMPANY *</Label><input className="ui-input" value={form.company} onChange={e => set('company', e.target.value)} /></div>
            <div><Label>REGION</Label><input className="ui-input" placeholder="US, Canada East…" value={form.region} onChange={e => set('region', e.target.value)} /></div>
            <div><Label>COMMODITY</Label><input className="ui-input" placeholder="Citrus, Grapes" value={form.commodity} onChange={e => set('commodity', e.target.value)} /></div>
            <div><Label>BLUE BOOK SCORE</Label><input type="number" className="ui-input" value={form.blueBook} onChange={e => set('blueBook', e.target.value)} /></div>
            <div><Label>CONTACT</Label><input className="ui-input" value={form.contactName} onChange={e => set('contactName', e.target.value)} /></div>
            <div><Label>PHONE</Label><input className="ui-input" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div style={{ gridColumn: '1 / -1' }}><Label>EMAIL</Label><input type="email" className="ui-input" value={form.email} onChange={e => set('email', e.target.value)} /></div>
            <div style={{ gridColumn: '1 / -1' }}><Label>NOTES</Label><input className="ui-input" placeholder="e.g. Partial citrus interest" value={form.notes} onChange={e => set('notes', e.target.value)} /></div>
            <div>
              <Label>STAGE</Label>
              <select className="ui-select" value={form.stage} onChange={e => set('stage', e.target.value)}>
                {STAGES.map(x => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
            <div>
              <Label>LINKED LEAD / CUSTOMER</Label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="ui-select" style={{ flex: 1, minWidth: 0 }} value={form.contactId || ''} onChange={e => set('contactId', e.target.value)}>
                  <option value="">— Not linked —</option>
                  {contacts.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
                {!form.contactId && <button type="button" className="btn btn-glass" style={{ padding: '4px 10px', fontSize: '0.72rem' }} onClick={createLead}>+ New lead</button>}
              </div>
              {similar.length > 0 && (
                <div style={{ marginTop: 8, background: 'rgba(245,158,11,0.12)', borderRadius: 8, padding: '8px 10px', fontSize: '0.78rem' }}>
                  <div style={{ fontWeight: 700, color: '#f59e0b', marginBottom: 4 }}>⚠ Similar companies already exist — link one instead of creating a duplicate:</div>
                  {similar.map(c => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                      <span style={{ flex: 1 }}>{c.name} <span style={{ color: 'var(--text-muted)' }}>({c.type}{c.city ? `, ${c.city}` : ''})</span></span>
                      <button type="button" className="btn btn-glass" style={{ padding: '2px 10px', fontSize: '0.72rem' }} onClick={() => set('contactId', c.id)}>Link</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {!row && (
              <>
                <div style={{ gridColumn: '1 / -1' }}>
                  <Label>FIRST COMMENT</Label>
                  <textarea className="ui-input" rows={4} style={{ width: '100%', resize: 'vertical' }} value={form.comments} onChange={e => set('comments', e.target.value)} />
                </div>
                <div><Label>COMMENT DATE</Label><input type="date" className="ui-input" max={today()} value={form.commentDate} onChange={e => set('commentDate', e.target.value)} /></div>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-glass" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" style={{ flex: 2 }} onClick={save} disabled={saving}>
              {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : row ? 'Save changes' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const CommentsModal = ({ row, onClose, onLatest }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editDate, setEditDate] = useState('');

  useEffect(() => {
    followUpsApi.getComments(row.id).then(setItems).catch(e => alert(e.message || 'Could not load')).finally(() => setLoading(false));
  }, [row.id]);

  const refresh = async () => {
    const list = await followUpsApi.getComments(row.id);
    setItems(list);
    onLatest(row.id, list);
  };
  const add = async () => {
    if (!text.trim()) return;
    setSaving(true);
    try { await followUpsApi.addComment(row.id, text, date); setText(''); setDate(today()); await refresh(); }
    catch (e) { alert(e.message || 'Could not add'); }
    finally { setSaving(false); }
  };
  const startEdit = (c) => { setEditId(c.id); setEditText(c.text); setEditDate(new Date(c.createdAt).toLocaleDateString('en-CA')); };
  const saveEdit = async () => {
    if (!editText.trim()) return;
    try { await followUpsApi.updateComment(row.id, editId, { text: editText, date: editDate }); setEditId(null); await refresh(); }
    catch (e) { alert(e.message || 'Could not save'); }
  };
  const del = async (c) => {
    if (!window.confirm('Delete this comment?')) return;
    try { await followUpsApi.deleteComment(row.id, c.id); await refresh(); } catch (e) { alert(e.message || 'Could not delete'); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: 640, padding: 0, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-glass-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{row.company} — comments</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <textarea className="ui-input" rows={3} placeholder="Add a comment…" style={{ width: '100%', resize: 'vertical' }} value={text} onChange={e => setText(e.target.value)} />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input type="date" className="ui-input" max={today()} value={date} onChange={e => setDate(e.target.value)} style={{ width: 170 }} />
              <div style={{ flex: 1 }} />
              <button className="btn btn-primary" onClick={add} disabled={saving || !text.trim()}>
                {saving ? <Loader2 size={14} className="animate-spin" /> : <><Plus size={14} /> Add comment</>}
              </button>
            </div>
          </div>
          {loading ? <Loader2 size={16} className="animate-spin" /> : items.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No comments yet.</div>
          ) : items.map(c => (
            <div key={c.id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '10px 12px' }}>
              {editId === c.id ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <textarea className="ui-input" rows={3} style={{ width: '100%', resize: 'vertical' }} value={editText} onChange={e => setEditText(e.target.value)} />
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="date" className="ui-input" max={today()} value={editDate} onChange={e => setEditDate(e.target.value)} style={{ width: 170 }} />
                    <div style={{ flex: 1 }} />
                    <button className="btn btn-glass" onClick={() => setEditId(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={saveEdit} disabled={!editText.trim() || !editDate}>Save</button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                    <strong>{new Date(c.createdAt).toLocaleDateString()}</strong>{c.author ? ` · ${c.author}` : ''}
                    <div style={{ flex: 1 }} />
                    {isAdminUser && <button className="icon-btn" title="Edit date / text" onClick={() => startEdit(c)}><Edit3 size={12} /></button>}
                    {isAdminUser && <button className="icon-btn" title="Delete" onClick={() => del(c)}><Trash2 size={12} /></button>}
                  </div>
                  <div style={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>{c.text}</div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const th = { padding: '10px 12px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', whiteSpace: 'nowrap', borderBottom: '1px solid var(--border-glass-light)' };
const td = { padding: '10px 12px', fontSize: '0.85rem', verticalAlign: 'top', borderBottom: '1px solid var(--border-glass-light)' };

const FollowUpPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [stage, setStage] = useState('');
  const [modal, setModal] = useState(null); // null | 'new' | row
  const [commentsRow, setCommentsRow] = useState(null);
  const [contacts, setContacts] = useState([]);
  useEffect(() => { contactsApi.getAll().then(r => setContacts(Array.isArray(r) ? r : [])).catch(() => {}); }, []);

  // Link a row to an existing lead/customer (send the whole row: the server overwrites unsent fields)
  const linkRow = async (r, c) => {
    try {
      const saved = await followUpsApi.update(r.id, { region: r.region, company: r.company, commodity: r.commodity, blueBook: r.blueBook, contactName: r.contactName, email: r.email, phone: r.phone, notes: r.notes, stage: r.stage, contactId: c.id });
      setRows(prev => prev.map(x => x.id === r.id ? { ...x, ...saved, history: x.history } : x));
    } catch (e) { alert(e.message || 'Could not link'); }
  };
  const setLatest = (id, list) => setRows(prev => prev.map(r => r.id === id ? { ...r, comments: list[0]?.text || null, history: list.slice(0, 3) } : r));

  useEffect(() => {
    followUpsApi.getAll().then(r => setRows(Array.isArray(r) ? r : [])).catch(e => setError(e.message || 'Could not load')).finally(() => setLoading(false));
  }, []);

  const regions = useMemo(() => [...new Set(rows.map(r => r.region).filter(Boolean))].sort(), [rows]);
  const lastTs = (r) => new Date(r.history?.[0]?.createdAt || r.updatedAt || 0).getTime();
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...rows].sort((a, b) => lastTs(b) - lastTs(a)).filter(r =>
      (!region || r.region === region) && (!stage || (r.stage || 'Prospecting') === stage) &&
      (!s || [r.company, r.contactName, r.email, r.phone, r.commodity, r.notes, r.comments, r.region].some(v => (v || '').toLowerCase().includes(s))));
  }, [rows, q, region]);

  const onSaved = (saved) => {
    setRows(prev => [saved, ...prev.filter(r => r.id !== saved.id)]);
    setModal(null);
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.company}"?`)) return;
    try { await followUpsApi.delete(r.id); setRows(prev => prev.filter(x => x.id !== r.id)); } catch (e) { alert(e.message || 'Could not delete'); }
  };

  return (
    <div className="glass-panel" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}><ClipboardList size={18} className="text-orange" /> Follow-ups</h3>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{shown.length} / {rows.length}</span>
        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
          <input className="ui-input" style={{ paddingLeft: 30, width: 240 }} placeholder="Search company, contact, notes…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select className="ui-select" value={region} onChange={e => setRegion(e.target.value)}>
          <option value="">All regions</option>
          {regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="ui-select" value={stage} onChange={e => setStage(e.target.value)}>
          <option value="">All stages</option>
          {STAGES.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        {isAdminUser && <button className="btn btn-primary" onClick={() => setModal('new')}><Plus size={14} /> Add</button>}
      </div>

      {loading ? (
        <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 size={18} className="animate-spin" /></div>
      ) : error ? (
        <div style={{ padding: 24, color: '#ef4444' }}>{error}</div>
      ) : shown.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>{rows.length ? 'No matches.' : 'No follow-ups yet. Click Add.'}</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1200 }}>
            <thead>
              <tr>
                {['Region', 'Company', 'Stage', 'Commodity', 'Blue Book', 'Contact', 'Email', 'Phone', 'Notes', 'Latest comments (newest first)', ''].map(h => <th key={h} style={th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.id}>
                  <td style={td}>{r.region || '—'}</td>
                  <td style={{ ...td, fontWeight: 700 }}>
                    {r.company}
                    {r.contact && <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#38bdf8' }}>🔗 {r.contact.type}: {r.contact.name}</div>}
                    {!r.contact && similarContacts(r, contacts).map(c => (
                      <div key={c.id} style={{ fontSize: '0.68rem', fontWeight: 600, color: '#f59e0b', marginTop: 2 }}>
                        ⚠ Already in {c.type}s: {c.name}
                        {isAdminUser && <button className="btn btn-glass" style={{ padding: '1px 8px', fontSize: '0.66rem', marginLeft: 6 }} onClick={() => linkRow(r, c)}>Link</button>}
                      </div>
                    ))}
                  </td>
                  <td style={td}>
                    <span style={{ background: `${STAGE_COLOR[r.stage] || '#94a3b8'}22`, color: STAGE_COLOR[r.stage] || '#94a3b8', borderRadius: 4, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{r.stage || 'Prospecting'}</span>
                  </td>
                  <td style={td}>{r.commodity || '—'}</td>
                  <td style={td}>{r.blueBook ?? '—'}</td>
                  <td style={td}>{r.contactName || '—'}</td>
                  <td style={td}>{r.email ? <a href={`mailto:${r.email}`} style={{ color: '#38bdf8' }}>{r.email}</a> : '—'}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{r.phone || '—'}</td>
                  <td style={{ ...td, minWidth: 140 }}>{r.notes || '—'}</td>
                  <td style={{ ...td, minWidth: 280, whiteSpace: 'pre-wrap' }}>
                    {r.history?.length ? r.history.map(c => (
                      <div key={c.id} style={{ marginBottom: 6 }}>
                        <strong style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{new Date(c.createdAt).toLocaleDateString()}</strong>{' '}
                        {c.text}
                      </div>
                    )) : (r.comments || '—')}
                    <div style={{ marginTop: 6 }}>
                      <button className="btn btn-glass" style={{ padding: '3px 10px', fontSize: '0.72rem' }} onClick={() => setCommentsRow(r)}>
                        <MessageSquare size={12} /> All / add
                      </button>
                    </div>
                  </td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                    {isAdminUser && <button className="icon-btn" title="Edit" onClick={() => setModal(r)}><Edit3 size={14} /></button>}
                    {isAdminUser && <button className="icon-btn" title="Delete" onClick={() => remove(r)}><Trash2 size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {commentsRow && <CommentsModal row={commentsRow} onClose={() => setCommentsRow(null)} onLatest={setLatest} />}
      {modal && <FollowUpModal row={modal === 'new' ? null : modal} contacts={contacts} onClose={() => setModal(null)} onSaved={onSaved} />}
    </div>
  );
};

export default FollowUpPage;
