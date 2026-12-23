import React from 'react';
import { Plus, X } from 'lucide-react';
import { PRODUCTS, PACK_OPTIONS, varietyOptions } from '../constants/products';

// Cargo lines of one shipment — a truck/container can carry several products, varieties and packagings.
// Each line: product, variety, packaging (code or weight), boxes, net kg, gross kg.
export const EMPTY_LINE = { product: '', variety: '', packaging: '', boxes: '', netWeight: '', grossWeight: '' };

export const toLines = (items) => (items || []).map(i => ({
  product: i.product || '', variety: i.variety || '', packaging: i.packaging || '',
  boxes: i.boxes ?? '', netWeight: i.netWeight ?? '', grossWeight: i.grossWeight ?? '',
}));

export const validLines = (lines) => lines.filter(l => l.product && parseInt(l.boxes) > 0);

export const sumLines = (lines) => ({
  boxes: lines.reduce((s, l) => s + (parseInt(l.boxes) || 0), 0),
  net: lines.reduce((s, l) => s + (parseFloat(l.netWeight) || 0), 0),
  gross: lines.reduce((s, l) => s + (parseFloat(l.grossWeight) || 0), 0),
});

const fmt = (n) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

// e.g. "Tomato (Plum, Cherry) + Courgette"
export const describeLines = (lines) => {
  const by = {};
  lines.forEach(l => { if (!l.product) return; (by[l.product] = by[l.product] || new Set()); if (l.variety) by[l.product].add(l.variety); });
  return Object.entries(by).map(([p, v]) => (v.size ? `${p} (${[...v].join(', ')})` : p)).join(' + ');
};

const CargoLinesEditor = ({ lines, onChange, compact = false }) => {
  const set = (i, patch) => onChange(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const sty = compact ? { padding: '6px 10px', fontSize: '0.84rem' } : undefined;
  const t = sumLines(lines);

  return (
    <div>
      <datalist id="cargo-pack-options">{PACK_OPTIONS.map(p => <option key={p} value={p} />)}</datalist>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ border: '1px solid var(--glass-border, rgba(255,255,255,0.1))', borderRadius: 10, padding: 10, display: 'grid', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
              <select className="ui-input" style={sty} value={l.product}
                onChange={e => set(i, { product: e.target.value, variety: PRODUCTS[e.target.value]?.includes(l.variety) ? l.variety : '' })}>
                <option value="">— Product —</option>
                {Object.keys(PRODUCTS).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <select className="ui-input" style={sty} value={l.variety} onChange={e => set(i, { variety: e.target.value })}>
                <option value="">— Variety (optional) —</option>
                {varietyOptions(l.product, l.variety).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              {lines.length > 1 ? (
                <button type="button" onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.6)', padding: 4 }}>
                  <X size={16} />
                </button>
              ) : <span />}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: 8 }}>
              <input className="ui-input" style={sty} list="cargo-pack-options" placeholder="Packaging (e.g. PCB212)"
                value={l.packaging} onChange={e => set(i, { packaging: e.target.value })} />
              <input type="number" className="ui-input" style={sty} placeholder="Boxes" min="0"
                value={l.boxes} onChange={e => set(i, { boxes: e.target.value })} />
              <input type="number" className="ui-input" style={sty} placeholder="Net kg" min="0" step="any"
                value={l.netWeight} onChange={e => set(i, { netWeight: e.target.value })} />
              <input type="number" className="ui-input" style={sty} placeholder="Gross kg" min="0" step="any"
                value={l.grossWeight} onChange={e => set(i, { grossWeight: e.target.value })} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-glass" style={{ padding: '4px 10px', fontSize: '0.75rem' }}
          onClick={() => onChange([...lines, { ...EMPTY_LINE }])}>
          <Plus size={12} /> Add product line
        </button>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Total: <strong style={{ color: 'var(--orange-primary)' }}>{t.boxes.toLocaleString()} boxes</strong>
          {t.net > 0 && <> · net {fmt(t.net)} kg</>}{t.gross > 0 && <> · gross {fmt(t.gross)} kg</>}
        </span>
      </div>
    </div>
  );
};

// Read-only table for the shipment detail view.
export const CargoLinesTable = ({ items }) => {
  const lines = toLines(items);
  const t = sumLines(lines);
  const th = { textAlign: 'left', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', padding: '4px 8px' };
  const td = { fontSize: '0.84rem', padding: '5px 8px', borderTop: '1px solid rgba(255,255,255,0.06)' };
  const num = { ...td, textAlign: 'right' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>
          <th style={th}>Product</th><th style={th}>Variety</th><th style={th}>Packaging</th>
          <th style={{ ...th, textAlign: 'right' }}>Boxes</th><th style={{ ...th, textAlign: 'right' }}>Net kg</th><th style={{ ...th, textAlign: 'right' }}>Gross kg</th>
        </tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td style={td}>{l.product || '—'}</td><td style={td}>{l.variety || '—'}</td><td style={td}>{l.packaging || '—'}</td>
              <td style={num}>{l.boxes !== '' ? Number(l.boxes).toLocaleString() : '—'}</td>
              <td style={num}>{l.netWeight !== '' ? fmt(l.netWeight) : '—'}</td>
              <td style={num}>{l.grossWeight !== '' ? fmt(l.grossWeight) : '—'}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...td, fontWeight: 700 }} colSpan={3}>Total</td>
            <td style={{ ...num, fontWeight: 700 }}>{t.boxes.toLocaleString()}</td>
            <td style={{ ...num, fontWeight: 700 }}>{t.net ? fmt(t.net) : '—'}</td>
            <td style={{ ...num, fontWeight: 700 }}>{t.gross ? fmt(t.gross) : '—'}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default CargoLinesEditor;
