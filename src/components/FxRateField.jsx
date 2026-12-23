import React, { useEffect, useRef, useState } from 'react';
import { fxApi } from '../services/api';
import { fmtMoney } from '../utils/money';

// "1 EUR = [rate] USD" input, auto-filled from the ECB rate for `date` and always editable.
// Shows the USD equivalent of `amount`. Renders nothing for USD.
const FxRateField = ({ currency, date, value, onChange, amount }) => {
  const [note, setNote] = useState('');
  const first = useRef(true);
  useEffect(() => {
    const skip = first.current && value; // opening an existing record: keep its saved rate
    first.current = false;
    if (currency === 'USD') { onChange(''); setNote(''); return; }
    if (skip) return;
    let live = true;
    setNote('Looking up rate…');
    fxApi.rate(currency, date || undefined)
      .then(r => { if (live) { onChange(String(Number(r.rate).toFixed(6))); setNote(`ECB rate ${r.date}`); } })
      .catch(e => { if (live) setNote(e.message || 'Rate unavailable — enter it manually'); });
    return () => { live = false; };
  }, [currency, date]); // eslint-disable-line react-hooks/exhaustive-deps

  if (currency === 'USD') return null;
  const usd = parseFloat(amount) > 0 && parseFloat(value) > 0 ? parseFloat(amount) * parseFloat(value) : null;
  return (
    <div>
      <label className="text-muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: 4 }}>1 {currency} = ? USD</label>
      <input className="ui-input" type="number" step="0.0001" min="0" value={value} onChange={e => { onChange(e.target.value); setNote('manual rate'); }} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 3 }}>{note}</div>
      {usd != null && <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#22c55e', marginTop: 4 }}>≈ {fmtMoney(usd, 'USD')} USD</div>}
    </div>
  );
};

export default FxRateField;
