import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Plus, Upload, Download, Save, Trash2, X } from 'lucide-react';
import { priceListsApi } from '../services/api';
import { COLUMNS, readPriceList, downloadPriceList } from '../utils/priceListExcel';

const MARKETS = [
  { id: 'US', label: 'US', currency: 'USD' },
  { id: 'CANADA', label: 'Canada', currency: 'CAD' },
  { id: 'EUROPE', label: 'Europe', currency: 'EUR' },
  { id: 'UK', label: 'UK', currency: 'GBP' },
];
const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP'];

const day = (d) => String(d || '').slice(0, 10);
const mondayOf = (date) => {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const toRows = (items) => (items || []).map(it => Object.fromEntries(COLUMNS.map(([k]) => [k, it[k] ?? ''])));
const emptyRow = () => Object.fromEntries(COLUMNS.map(([k]) => [k, '']));
// The same offer across weeks (price history is matched on this)
const rowKey = (r) => ['itemCode', 'product', 'variety', 'salesUnit', 'origin', 'size', 'deliveryTerms', 'grade']
  .map(k => String(r[k] ?? '').trim().toLowerCase()).join('|');

const cell = { padding: '2px 3px', borderBottom: '1px solid rgba(255,255,255,0.06)' };
const inputStyle = { padding: '4px 6px', fontSize: '0.8rem', width: '100%', borderRadius: 6 };
const headStyle = { padding: '6px', fontSize: '0.68rem', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: 'left', whiteSpace: 'nowrap' };

const PricingPage = () => {
  const [market, setMarket] = useState('US');
  const [lists, setLists] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState(null); // { currency, terms, notes, items }
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [newWeek, setNewWeek] = useState(mondayOf(new Date()));
  const fileRef = useRef(null);

  let role = '';
  try { role = JSON.parse(localStorage.getItem('citrus_user') || '{}').role || ''; } catch { /* ignore */ }
  const canEdit = ['admin', 'super admin', 'sales'].includes(role);
  const canDelete = ['admin', 'super admin'].includes(role);
  const info = MARKETS.find(m => m.id === market);
  const list = lists.find(l => l.id === selectedId) || null;
  const older = list ? lists.filter(l => day(l.weekStart) < day(list.weekStart)) : [];

  const open = (l) => {
    setSelectedId(l?.id || '');
    setDraft(l ? { currency: l.currency, terms: l.terms || '', notes: l.notes || '', items: toRows(l.items) } : null);
    setDirty(false);
  };

  const load = useCallback(async (m, selectId) => {
    setError('');
    try {
      const data = await priceListsApi.getAll(m);
      setLists(data);
      open(data.find(l => l.id === selectId) || data[0] || null);
    } catch (e) { setLists([]); open(null); setError(e.message); }
  }, []);

  useEffect(() => { load(market); }, [market, load]);

  const discardOk = () => !dirty || window.confirm('You have unsaved changes. Discard them?');
  const patch = (changes) => { setDraft(d => ({ ...d, ...changes })); setDirty(true); };
  const setRow = (i, key, value) => patch({ items: draft.items.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)) });

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(e.message); }
    setBusy(false);
  };

  // A new week starts as a copy of the latest one, so only the changes need typing
  const createWeek = () => {
    if (!discardOk()) return;
    run(async () => {
      const source = lists[0];
      const created = await priceListsApi.create({
        market, weekStart: mondayOf(newWeek),
        currency: source?.currency || info.currency, terms: source?.terms || '', notes: '',
        items: source ? toRows(source.items) : [],
      });
      await load(market, created.id);
    });
  };

  const save = () => run(async () => {
    await priceListsApi.update(list.id, draft);
    await load(market, list.id);
  });

  const remove = () => {
    if (!window.confirm(`Delete the ${info.label} price list of week ${day(list.weekStart)}? This cannot be undone.`)) return;
    run(async () => { await priceListsApi.delete(list.id); await load(market); });
  };

  const importFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    run(async () => {
      const { items, title } = await readPriceList(file);
      if (!items.length) throw new Error('No product rows found in the file.');
      const other = title.includes('|') ? title.split('|')[1].trim() : '';
      if (other && other.toLowerCase() !== info.label.toLowerCase()
        && !window.confirm(`This file says "${other}" but you are on ${info.label}. Import it here anyway?`)) return;
      if (draft.items.length && !window.confirm(`Replace the ${draft.items.length} rows of this week with ${items.length} rows from the file?`)) return;
      patch({ items });
    });
  };

  const priceIn = (l, key) => l.items.find(it => rowKey(it) === key)?.price;
  const change = (row) => {
    const before = older[0] ? priceIn(older[0], rowKey(row)) : null;
    const now = row.price === '' ? null : Number(row.price);
    if (before == null || now == null) return null;
    const diff = Math.round((now - before) * 100) / 100;
    if (!diff) return <span style={{ color: 'var(--text-muted)' }}>=</span>;
    return <span style={{ color: diff > 0 ? '#22c55e' : '#ef4444', whiteSpace: 'nowrap' }}>{diff > 0 ? '▲' : '▼'} {Math.abs(diff).toFixed(2)}</span>;
  };

  const q = search.trim().toLowerCase();
  const visible = draft ? draft.items.map((r, i) => [r, i]).filter(([r]) => !q || Object.values(r).join(' ').toLowerCase().includes(q)) : [];
  const history = showHistory ? older.slice(0, 4) : [];

  return (
    <div style={{ padding: '0 4px' }}>
      <h2 style={{ margin: '0 0 12px' }}>Weekly Pricing</h2>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {MARKETS.map(m => (
          <button key={m.id} className={market === m.id ? 'btn btn-primary' : 'btn btn-glass'}
            onClick={() => { if (m.id !== market && discardOk()) { setLists([]); open(null); setMarket(m.id); } }}>{m.label}</button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <select className="ui-select" value={selectedId} style={{ minWidth: 180 }}
          onChange={e => { if (discardOk()) open(lists.find(l => l.id === e.target.value)); }}>
          {!lists.length && <option value="">No price lists yet</option>}
          {lists.map(l => <option key={l.id} value={l.id}>Week of {day(l.weekStart)}</option>)}
        </select>
        {canEdit && (<>
          <input type="date" className="ui-input" style={{ width: 150 }} value={newWeek} onChange={e => setNewWeek(e.target.value)} />
          <button className="btn btn-glass" onClick={createWeek} disabled={busy || !newWeek}><Plus size={14} /> New week</button>
        </>)}
        {draft && (<>
          {canEdit && (<>
            <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={importFile} />
            <button className="btn btn-glass" onClick={() => fileRef.current.click()} disabled={busy}><Upload size={14} /> Import Excel</button>
          </>)}
          <button className="btn btn-glass" disabled={busy}
            onClick={() => run(() => downloadPriceList({ marketLabel: info.label, weekStart: day(list.weekStart), ...draft }))}>
            <Download size={14} /> Export Excel
          </button>
          {canEdit && <button className="btn btn-primary" onClick={save} disabled={busy || !dirty}><Save size={14} /> {dirty ? 'Save changes' : 'Saved'}</button>}
          {canDelete && <button className="btn btn-glass" onClick={remove} disabled={busy} style={{ color: '#ef4444' }}><Trash2 size={14} /></button>}
        </>)}
      </div>

      {error && <div style={{ color: '#ef4444', marginBottom: 10 }}>{error}</div>}

      {!draft ? (
        <div style={{ color: 'var(--text-muted)' }}>
          No price list for {info.label} yet.{canEdit && ' Pick a date, press "New week", then import your Excel file or add rows.'}
        </div>
      ) : (<>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' }}>
          <select className="ui-select" value={draft.currency} disabled={!canEdit} onChange={e => patch({ currency: e.target.value })}>
            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input className="ui-input" style={{ flex: 1, minWidth: 220 }} placeholder="Terms / location" value={draft.terms} disabled={!canEdit}
            onChange={e => patch({ terms: e.target.value })} />
          <input className="ui-input" style={{ width: 200 }} placeholder="Search rows" value={search} onChange={e => setSearch(e.target.value)} />
          <label style={{ fontSize: '0.82rem', display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
            <input type="checkbox" checked={showHistory} onChange={e => setShowHistory(e.target.checked)} /> Previous weeks
          </label>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 1400 }}>
            <thead><tr>
              {COLUMNS.map(([key, label]) => (
                <React.Fragment key={key}>
                  <th style={headStyle}>{label}</th>
                  {key === 'price' && (<>
                    <th style={headStyle}>Change</th>
                    {history.map(l => <th key={l.id} style={headStyle}>{day(l.weekStart).slice(5)}</th>)}
                  </>)}
                </React.Fragment>
              ))}
              {canEdit && <th style={headStyle} />}
            </tr></thead>
            <tbody>
              {visible.map(([row, i]) => (
                <tr key={i}>
                  {COLUMNS.map(([key, , width]) => (
                    <React.Fragment key={key}>
                      <td style={{ ...cell, minWidth: width * 6 }}>
                        <input className="ui-input" style={{ ...inputStyle, ...(key === 'price' ? { textAlign: 'right', fontWeight: 700 } : {}) }}
                          type={key === 'price' ? 'number' : 'text'} step="any" value={row[key]} disabled={!canEdit}
                          onChange={e => setRow(i, key, e.target.value)} />
                      </td>
                      {key === 'price' && (<>
                        <td style={{ ...cell, fontSize: '0.8rem' }}>{change(row)}</td>
                        {history.map(l => <td key={l.id} style={{ ...cell, fontSize: '0.8rem', textAlign: 'right' }}>{priceIn(l, rowKey(row)) ?? '—'}</td>)}
                      </>)}
                    </React.Fragment>
                  ))}
                  {canEdit && (
                    <td style={cell}>
                      <button type="button" title="Remove row" onClick={() => patch({ items: draft.items.filter((_, idx) => idx !== i) })}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.6)' }}><X size={14} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canEdit && (
          <button className="btn btn-glass" style={{ marginTop: 10 }} onClick={() => { setSearch(''); patch({ items: [...draft.items, emptyRow()] }); }}>
            <Plus size={14} /> Add row
          </button>
        )}
      </>)}
    </div>
  );
};

export default PricingPage;
