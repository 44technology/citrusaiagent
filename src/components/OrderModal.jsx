import React, { useState, useEffect } from 'react';
import { ShoppingBag, X, Loader2, Plus, Trash2, Calculator, FileText, Receipt, Ship, CheckCircle2, Link2, Unlink } from 'lucide-react';
import { contactsApi, portsApi, shipmentsApi } from '../services/api';
import FxRateField from './FxRateField';
import { CURRENCIES, currencyLabel } from '../utils/money';
import PortSelect from './PortSelect';

import { PRODUCTS } from '../constants/products';
import CountrySelect from './CountrySelect';

const EMPTY_ROW = { boxType: '', size: '', boxQty: '', price: '' };

const EMPTY = {
  grower: '',
  product: 'Mandarin',
  label: '',
  variety: 'Nadorcott',
  boxQuantity: '',
  purchasePrice: '',
  salePrice: '',
  currency: 'USD',   // USD | EUR | CAD — currency of this offer's prices
  fxRate: '',        // USD per 1 unit of currency (auto-filled, editable)
  expense: '',
  week: '',
  departureWeek: '',
  arrivalWeek: '',
  departurePort: '',
  arrivalPort: '',
  originCountry: '',
  destinationCountry: '',
  note: '',
  contactId: '',
  advancePaymentTerms: '',
  advancePaymentPct: '',
  advancePaymentAmount: '',
};

// ── Order pipeline strip: Order → PO → Invoice → Shipment → Delivered ──
const PipelineStrip = ({ order, linkedShipments }) => {
  const poCount   = order.purchaseOrders?.length || 0;
  const invCount  = order.invoices?.length || 0;
  const shipCount = linkedShipments.length;
  const delivered = order.status === 'completed' ||
    (shipCount > 0 && linkedShipments.every(s => ['Delivered', 'Empty Return Pending', 'Empty Returned'].includes(s.status)));

  const steps = [
    { label: 'Order',     icon: ShoppingBag,  done: true,          detail: `#${order.referenceId}` },
    { label: 'PO',        icon: FileText,     done: poCount > 0,   detail: poCount > 0 ? `${poCount} PO` : 'Not created' },
    { label: 'Invoice',   icon: Receipt,      done: invCount > 0,  detail: invCount > 0 ? `${invCount} invoice${invCount > 1 ? 's' : ''}` : 'Not issued' },
    { label: 'Shipment',  icon: Ship,         done: shipCount > 0, detail: shipCount > 0 ? `${shipCount} container${shipCount > 1 ? 's' : ''}` : 'Not linked' },
    { label: 'Delivered', icon: CheckCircle2, done: delivered,     detail: delivered ? 'Complete' : 'Pending' },
  ];

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', padding: '14px 8px 10px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border-glass-light)' }}>
      {steps.map((step, idx) => {
        const Icon = step.icon;
        const color = step.done ? '#22c55e' : 'var(--text-muted)';
        return (
          <React.Fragment key={step.label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 auto', width: 92 }}>
              <div style={{
                width: 38, height: 38, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: step.done ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.04)',
                border: `2px solid ${step.done ? '#22c55e' : 'rgba(255,255,255,0.12)'}`,
              }}>
                <Icon size={16} style={{ color }} />
              </div>
              <div style={{ marginTop: 5, fontSize: '0.72rem', fontWeight: 700, color: step.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{step.label}</div>
              <div style={{ fontSize: '0.62rem', color, marginTop: 1, textAlign: 'center' }}>{step.detail}</div>
            </div>
            {idx < steps.length - 1 && (
              <div style={{ flex: 1, height: 2, marginTop: 19, minWidth: 12, background: steps[idx + 1].done ? '#22c55e' : 'rgba(255,255,255,0.1)' }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const Field = ({ label, children, span2 = false }) => (
  <div style={span2 ? { gridColumn: '1 / -1' } : {}}>
    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6, letterSpacing: '0.05em' }}>
      {label}
    </label>
    {children}
  </div>
);

// ── Inline P&L Calculator ────────────────────────────────────
const SYM = { USD: '$', EUR: '€', CAD: 'C$' };
const OrderPLCalculator = ({ totalPrice, totalBoxQty, currency = 'USD' }) => {
  const sym = SYM[currency] || '$';
  const [open, setOpen] = useState(false);
  const [salePrice, setSalePrice] = useState('');
  const [freight, setFreight] = useState('');
  const [customs, setCustoms] = useState('');
  const [handling, setHandling] = useState('');
  const [otherExp, setOtherExp] = useState('');

  const totalExpense = [freight, customs, handling, otherExp].reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalSale = (parseFloat(salePrice) || 0) * totalBoxQty;
  const netProfit = totalSale - totalPrice - totalExpense;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        style={{
          width: '100%', padding: '12px 16px', borderRadius: 10, cursor: 'pointer',
          background: 'rgba(255,107,0,0.06)', border: '1px dashed rgba(255,107,0,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          color: 'var(--orange-primary)', fontSize: '0.85rem', fontWeight: 600,
        }}>
        <Calculator size={16} /> Open P&L Calculator
      </button>
    );
  }

  return (
    <div style={{ padding: 16, borderRadius: 12, background: '#1a1f2e', border: '1px solid rgba(255,107,0,0.25)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calculator size={15} style={{ color: 'var(--orange-primary)' }} />
          <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>P&L Calculator</span>
        </div>
        <button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}>
          <X size={14} />
        </button>
      </div>

      {/* Purchase total (from box rows) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, marginBottom: 10 }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Purchase (from box rows)</span>
        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{sym}{totalPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        <div>
          <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>SALE PRICE / BOX ({currency})</label>
          <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={salePrice} onChange={e => setSalePrice(e.target.value)} style={{ fontSize: '0.84rem' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>FREIGHT ({currency})</label>
          <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={freight} onChange={e => setFreight(e.target.value)} style={{ fontSize: '0.84rem' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>CUSTOMS ({currency})</label>
          <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={customs} onChange={e => setCustoms(e.target.value)} style={{ fontSize: '0.84rem' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>HANDLING ({currency})</label>
          <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={handling} onChange={e => setHandling(e.target.value)} style={{ fontSize: '0.84rem' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>OTHER EXPENSE ({currency})</label>
          <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={otherExp} onChange={e => setOtherExp(e.target.value)} style={{ fontSize: '0.84rem' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ width: '100%', padding: '8px 12px', borderRadius: 8, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <div style={{ fontSize: '0.65rem', color: '#f59e0b', fontWeight: 700, marginBottom: 2 }}>TOTAL EXPENSE</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#f59e0b' }}>{sym}{totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 6 }}>
        <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', textAlign: 'center' }}>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>TOTAL SALE</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#22c55e' }}>{sym}{totalSale.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', textAlign: 'center' }}>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>TOTAL COST</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ef4444' }}>{sym}{(totalPrice + totalExpense).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div style={{ padding: '10px 12px', borderRadius: 8, background: netProfit >= 0 ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)', textAlign: 'center', border: `1px solid {sym}{netProfit >= 0 ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}` }}>
          <div style={{ fontSize: '0.65rem', color: netProfit >= 0 ? '#22c55e' : '#ef4444', fontWeight: 600, marginBottom: 2 }}>NET PROFIT</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: netProfit >= 0 ? '#22c55e' : '#ef4444' }}>{sym}{Math.abs(netProfit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
      </div>
    </div>
  );
};

const OrderModal = ({ isOpen, onClose, onAdd, onEdit, initialData, customers, userRole, userContactId }) => {
  const isEdit = !!initialData;
  const isCustomer = userRole === 'customer';
  const isSuperAdmin = userRole === 'super admin';

  const [form, setForm] = useState({ ...EMPTY });
  const [boxRows, setBoxRows] = useState([{ ...EMPTY_ROW }]);
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '', company: '' });
  const [submitting, setSubmitting] = useState(false);
  const [ports, setPorts] = useState([]);
  const [allShipments, setAllShipments] = useState([]);
  const [linkShipmentId, setLinkShipmentId] = useState('');
  const [linking, setLinking] = useState(false);

  // Load shipments for linking (edit mode only)
  useEffect(() => {
    if (isOpen && isEdit) {
      shipmentsApi.getAll().then(d => setAllShipments(Array.isArray(d) ? d : [])).catch(() => {});
    }
  }, [isOpen, initialData?.id]);

  const linkedShipments    = isEdit ? allShipments.filter(s => s.orderId === initialData.id) : [];
  const availableShipments = isEdit ? allShipments.filter(s => !s.orderId) : [];

  const handleLinkShipment = async () => {
    if (!linkShipmentId) return;
    setLinking(true);
    try {
      await shipmentsApi.update(linkShipmentId, { orderId: initialData.id });
      setAllShipments(p => p.map(s => s.id === linkShipmentId ? { ...s, orderId: initialData.id } : s));
      setLinkShipmentId('');
    } catch (err) { alert('Link failed: ' + err.message); }
    finally { setLinking(false); }
  };

  const handleUnlinkShipment = async (shipmentId) => {
    if (!window.confirm('Unlink this container from the order?')) return;
    setLinking(true);
    try {
      await shipmentsApi.update(shipmentId, { orderId: '' });
      setAllShipments(p => p.map(s => s.id === shipmentId ? { ...s, orderId: null } : s));
    } catch (err) { alert('Unlink failed: ' + err.message); }
    finally { setLinking(false); }
  };

  useEffect(() => {
    if (!isOpen) return;
    portsApi.getAll().then(setPorts).catch(() => {});
    if (initialData) {
      setForm({
        grower:        initialData.grower || '',
        product:       initialData.product || 'Mandarin',
        label:         initialData.label || '',
        variety:       initialData.variety || '',
        boxQuantity:   initialData.boxQuantity || '',
        purchasePrice: initialData.purchasePrice || '',
        salePrice:     initialData.salePrice || '',
        currency:      initialData.currency || 'USD',
        fxRate:        initialData.currency && initialData.currency !== 'USD' ? String(initialData.fxRate ?? '') : '',
        expense:       initialData.expense || '',
        week:          initialData.week || '',
        departureWeek: initialData.departureWeek || '',
        arrivalWeek:   initialData.arrivalWeek || '',
        departurePort: initialData.departurePort || '',
        arrivalPort:   initialData.arrivalPort || '',
        originCountry: initialData.originCountry || '',
        destinationCountry: initialData.destinationCountry || '',
        note:          initialData.note || '',
        contactId:     initialData.contactId || '',
        advancePaymentTerms:  initialData.advancePaymentTerms || '',
        advancePaymentPct:    initialData.advancePaymentPct || '',
        advancePaymentAmount: initialData.advancePaymentAmount || '',
      });
      // Parse boxRows from boxType JSON if exists
      try {
        const parsed = JSON.parse(initialData.boxType || '[]');
        setBoxRows(Array.isArray(parsed) && parsed.length > 0 ? parsed : [{ ...EMPTY_ROW }]);
      } catch {
        setBoxRows(initialData.boxType ? [{ boxType: initialData.boxType, size: '', boxQty: initialData.boxQuantity || '', price: '' }] : [{ ...EMPTY_ROW }]);
      }
    } else {
      setForm({ ...EMPTY, contactId: isCustomer ? (userContactId || '') : '' });
      setBoxRows([{ ...EMPTY_ROW }]);
      setIsNewCustomer(false);
    }
  }, [isOpen, initialData]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleProductChange = (product) => {
    const varieties = PRODUCTS[product] || [];
    set('product', product);
    set('variety', varieties[0] || '');
  };

  // Box rows helpers
  const updateRow = (idx, field, value) => {
    setBoxRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };
  const addRow = () => setBoxRows(prev => [...prev, { ...EMPTY_ROW }]);
  const removeRow = (idx) => setBoxRows(prev => prev.length === 1 ? prev : prev.filter((_, i) => i !== idx));

  // Calculated totals from box rows
  const totalBoxQty = boxRows.reduce((s, r) => s + (parseInt(r.boxQty) || 0), 0);
  const totalPrice = boxRows.reduce((s, r) => {
    const qty = parseInt(r.boxQty) || 0;
    const price = parseFloat(r.price) || 0;
    return s + (qty * price);
  }, 0);

  // Row weight = boxType (kg) × boxQty
  const rowWeight = (r) => {
    const kg = parseFloat(r.boxType) || 0;
    const qty = parseInt(r.boxQty) || 0;
    return kg > 0 && qty > 0 ? (kg * qty).toLocaleString() : '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.product || !form.variety || totalBoxQty === 0) {
      alert('Product, Variety and at least one box row with quantity are required');
      return;
    }
    setSubmitting(true);
    try {
      let finalContactId = form.contactId;
      if (!isEdit && isNewCustomer) {
        if (!newCustomer.name || !newCustomer.phone) { alert('Please fill customer name and phone'); setSubmitting(false); return; }
        const created = await contactsApi.create({ ...newCustomer, type: 'Customer' });
        finalContactId = created.id;
      }
      if (!finalContactId) { alert('Please select a customer'); setSubmitting(false); return; }

      // Clean empty strings to null for numeric fields
      const clean = (v) => v === '' ? null : v;
      const data = {
        product: form.product,
        variety: form.variety,
        label: form.label || null,
        grower: form.grower || null,
        week: form.week || null,
        contactId: finalContactId,
        boxQuantity: totalBoxQty,
        boxType: JSON.stringify(boxRows.filter(r => r.boxType || r.boxQty)),
        purchasePrice: totalPrice > 0 ? totalPrice : null,
        salePrice: clean(form.salePrice),
        currency: form.currency,
        fxRate: form.currency === 'USD' ? undefined : form.fxRate,
        expense: clean(form.expense),
        departureWeek: clean(form.departureWeek),
        arrivalWeek: clean(form.arrivalWeek),
        advancePaymentTerms: clean(form.advancePaymentTerms),
        advancePaymentPct: clean(form.advancePaymentPct),
        advancePaymentAmount: clean(form.advancePaymentAmount),
        note: form.note || null,
        departurePort: form.departurePort || null,
        arrivalPort: form.arrivalPort || null,
        originCountry: form.originCountry || null,
        destinationCountry: form.destinationCountry || null,
      };
      if (isEdit) await onEdit(initialData.id, data);
      else await onAdd(data);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to save order: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;
  const varieties = PRODUCTS[form.product] || [];

  return (
    <div className="modal-overlay animate-fade-in">
      <div
        className="modal-content glass-panel"
        style={{ width: 740, maxWidth: '96vw', maxHeight: '92vh', overflowY: 'auto', padding: 0 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-glass-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'var(--bg-primary)', zIndex: 10 }}>
          <div className="flex-center gap-3">
            <ShoppingBag className="text-orange" size={22} />
            <div>
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>{isEdit ? `Order #${initialData?.referenceId}` : 'New Order'}</h2>
              {isEdit && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>Edit order details</p>}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Customer */}
          {!isCustomer && (
            <div style={{ background: 'rgba(255,107,0,0.04)', borderRadius: 10, padding: 16, border: '1px solid var(--border-glass-light)' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 10 }}>CUSTOMER</label>
              {!isEdit && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <button type="button" className={`btn ${!isNewCustomer ? 'btn-primary' : 'btn-glass'}`} style={{ flex: 1, fontSize: '0.82rem' }} onClick={() => setIsNewCustomer(false)}>Existing</button>
                  <button type="button" className={`btn ${isNewCustomer ? 'btn-primary' : 'btn-glass'}`} style={{ flex: 1, fontSize: '0.82rem' }} onClick={() => setIsNewCustomer(true)}>+ New Customer</button>
                </div>
              )}
              {isNewCustomer && !isEdit ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <input className="ui-input" placeholder="Name *" value={newCustomer.name} onChange={e => setNewCustomer(p => ({ ...p, name: e.target.value }))} />
                  <input className="ui-input" placeholder="Phone *" value={newCustomer.phone} onChange={e => setNewCustomer(p => ({ ...p, phone: e.target.value }))} />
                  <input className="ui-input" placeholder="Email" value={newCustomer.email} onChange={e => setNewCustomer(p => ({ ...p, email: e.target.value }))} />
                  <input className="ui-input" placeholder="Company" value={newCustomer.company} onChange={e => setNewCustomer(p => ({ ...p, company: e.target.value }))} />
                </div>
              ) : (
                <select className="ui-select" value={form.contactId} onChange={e => { const id = e.target.value; const cc = customers.find(c => c.id === id)?.currency; setForm(f => ({ ...f, contactId: id, ...(!initialData && cc ? { currency: cc, fxRate: '' } : {}) })); }} style={{ width: '100%' }}>
                  <option value="">-- Select Customer --</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}{c.company && c.company !== 'N/A' ? ` — ${c.company}` : ''}</option>)}
                </select>
              )}
            </div>
          )}

          {/* Pipeline: Order → PO → Invoice → Shipment → Delivered (edit only) */}
          {isEdit && <PipelineStrip order={initialData} linkedShipments={linkedShipments} />}

          {/* Product & Variety */}
          <div>
            <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>PRODUCT</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="PRODUCT *">
                <select className="ui-select" value={form.product} onChange={e => handleProductChange(e.target.value)}>
                  {Object.keys(PRODUCTS).map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="VARIETY *">
                <select className="ui-select" value={form.variety} onChange={e => set('variety', e.target.value)}>
                  {varieties.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </Field>
              <Field label="LABEL (optional)">
                <input className="ui-input" placeholder="e.g. Sweet Fresh" value={form.label} onChange={e => set('label', e.target.value)} />
              </Field>
              <Field label="GROWER">
                <input className="ui-input" placeholder="Grower name" value={form.grower} onChange={e => set('grower', e.target.value)} />
              </Field>
              <Field label="CURRENCY (prices of this offer)">
                <select className="ui-select" value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value, fxRate: '' }))}>
                  {CURRENCIES.map(c => <option key={c} value={c}>{currencyLabel(c)}</option>)}
                </select>
              </Field>
              {form.currency !== 'USD' && (
                <FxRateField currency={form.currency} value={form.fxRate} onChange={v => set('fxRate', v)} />
              )}
            </div>
          </div>

          {/* Box Rows Table */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', margin: 0, letterSpacing: '0.08em' }}>BOX DETAILS</p>
              <button type="button" className="btn btn-glass" style={{ padding: '4px 12px', fontSize: '0.76rem' }} onClick={addRow}>
                <Plus size={13} /> Add Row
              </button>
            </div>
            <div style={{ borderRadius: 10, border: '1px solid var(--border-glass)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,107,0,0.08)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: 'var(--orange-primary)', letterSpacing: '0.05em' }}>BOX TYPE (kg)</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: 'var(--orange-primary)', letterSpacing: '0.05em' }}>SIZE</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: 'var(--orange-primary)', letterSpacing: '0.05em' }}>BOX QTY</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: 'var(--orange-primary)', letterSpacing: '0.05em' }}>PRICE ($)</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>WEIGHT</th>
                    <th style={{ padding: '8px 6px', width: 32 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {boxRows.map((row, idx) => (
                    <tr key={idx} style={{ borderTop: '1px solid var(--border-glass-light)' }}>
                      <td style={{ padding: '6px 10px' }}>
                        <input className="ui-input" placeholder="e.g. 17" value={row.boxType} onChange={e => updateRow(idx, 'boxType', e.target.value)}
                          style={{ padding: '5px 8px', fontSize: '0.82rem', width: '100%' }} />
                      </td>
                      <td style={{ padding: '6px 10px' }}>
                        <input className="ui-input" placeholder="e.g. 113" value={row.size} onChange={e => updateRow(idx, 'size', e.target.value)}
                          style={{ padding: '5px 8px', fontSize: '0.82rem', width: '100%' }} />
                      </td>
                      <td style={{ padding: '6px 10px' }}>
                        <input type="number" className="ui-input" placeholder="0" value={row.boxQty} onChange={e => updateRow(idx, 'boxQty', e.target.value)}
                          style={{ padding: '5px 8px', fontSize: '0.82rem', width: '100%' }} />
                      </td>
                      <td style={{ padding: '6px 10px' }}>
                        <input type="number" step="0.01" className="ui-input" placeholder="0.00" value={row.price} onChange={e => updateRow(idx, 'price', e.target.value)}
                          style={{ padding: '5px 8px', fontSize: '0.82rem', width: '100%' }} />
                      </td>
                      <td style={{ padding: '6px 10px', color: '#22c55e', fontWeight: 600, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {rowWeight(row) ? `${rowWeight(row)} kg` : '—'}
                      </td>
                      <td style={{ padding: '6px 4px' }}>
                        {boxRows.length > 1 && (
                          <button type="button" onClick={() => removeRow(idx)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.5)', padding: 2 }}
                            onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={e => e.currentTarget.style.color = 'rgba(239,68,68,0.5)'}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Totals */}
                <tfoot>
                  <tr style={{ borderTop: '2px solid var(--border-glass)', background: 'rgba(255,107,0,0.04)' }}>
                    <td colSpan={2} style={{ padding: '8px 12px', fontWeight: 700, fontSize: '0.78rem', color: 'var(--orange-primary)' }}>TOTALS</td>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>{totalBoxQty || '—'}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: '#22c55e' }}>{totalPrice > 0 ? `${SYM[form.currency] || '$'}${totalPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}</td>
                    <td colSpan={2} style={{ padding: '8px 12px', fontWeight: 700, color: '#22c55e' }}>
                      {boxRows.reduce((s, r) => s + ((parseFloat(r.boxType) || 0) * (parseInt(r.boxQty) || 0)), 0) > 0
                        ? `${boxRows.reduce((s, r) => s + ((parseFloat(r.boxType) || 0) * (parseInt(r.boxQty) || 0)), 0).toLocaleString()} kg`
                        : ''}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* P&L Calculator (inline) */}
          <OrderPLCalculator totalPrice={totalPrice} totalBoxQty={totalBoxQty} currency={form.currency} />

          {/* Advance Payment */}
          <div>
            <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>ADVANCE PAYMENT</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <Field label="TERMS (DAYS)">
                <input type="number" className="ui-input" placeholder="e.g. 15, 30" min="0" value={form.advancePaymentTerms}
                  onChange={e => set('advancePaymentTerms', e.target.value)}
                />
              </Field>
              <Field label="ADVANCE (%)">
                <input type="number" className="ui-input" placeholder="e.g. 70" min="0" max="100" value={form.advancePaymentPct}
                  onChange={e => {
                    const pct = e.target.value;
                    set('advancePaymentPct', pct);
                    if (pct && totalPrice > 0) {
                      set('advancePaymentAmount', ((parseFloat(pct) / 100) * totalPrice).toFixed(2));
                    }
                  }}
                />
              </Field>
              <Field label="ADVANCE AMOUNT ($)">
                <input type="number" className="ui-input" placeholder="Auto-calculated" step="0.01" value={form.advancePaymentAmount}
                  onChange={e => set('advancePaymentAmount', e.target.value)}
                  style={{ background: form.advancePaymentPct ? 'rgba(255,107,0,0.06)' : undefined }}
                />
              </Field>
            </div>
            {form.advancePaymentTerms && form.advancePaymentAmount && (
              <div style={{ marginTop: 10, padding: '8px 14px', background: 'rgba(34,197,94,0.06)', borderRadius: 8, fontSize: '0.82rem', color: '#22c55e' }}>
                Advance Payment: <strong>${parseFloat(form.advancePaymentAmount).toLocaleString()}</strong> due within <strong>{form.advancePaymentTerms} days</strong>
              </div>
            )}
          </div>

          {/* Departure / Arrival */}
          <div>
            <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>DEPARTURE / ARRIVAL</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="ORIGIN COUNTRY">
                <CountrySelect value={form.originCountry} onChange={v => set('originCountry', v)} />
              </Field>
              <Field label="DESTINATION COUNTRY">
                <CountrySelect value={form.destinationCountry} onChange={v => set('destinationCountry', v)} />
              </Field>
              <Field label="DEPARTURE PORT / CITY">
                <PortSelect
                  value={form.departurePort}
                  onChange={v => set('departurePort', v)}
                  ports={ports.filter(p => !form.originCountry || !p.country || p.country === form.originCountry)}
                  onAddPort={async (name) => {
                    const p = await portsApi.create(name);
                    setPorts(prev => [...prev, p].sort((a, b) => a.name.localeCompare(b.name)));
                  }}
                  isSuperAdmin={isSuperAdmin}
                  placeholder="Select departure..."
                />
              </Field>
              <Field label="ARRIVAL PORT / CITY">
                <PortSelect
                  value={form.arrivalPort}
                  onChange={v => set('arrivalPort', v)}
                  ports={ports.filter(p => !form.destinationCountry || !p.country || p.country === form.destinationCountry)}
                  onAddPort={async (name) => {
                    const p = await portsApi.create(name);
                    setPorts(prev => [...prev, p].sort((a, b) => a.name.localeCompare(b.name)));
                  }}
                  isSuperAdmin={isSuperAdmin}
                  placeholder="Select arrival..."
                />
              </Field>
              <Field label="DEPARTURE WEEK">
                <input type="number" className="ui-input" placeholder="e.g. 22" min="1" max="53" value={form.departureWeek || ''} onChange={e => set('departureWeek', e.target.value)} />
              </Field>
              <Field label="ARRIVAL WEEK">
                <input type="number" className="ui-input" placeholder="e.g. 25" min="1" max="53" value={form.arrivalWeek || ''} onChange={e => set('arrivalWeek', e.target.value)} />
              </Field>
            </div>
          </div>

          {/* Note */}
          <Field label="NOTE">
            <textarea
              className="ui-input"
              placeholder="Order notes, special instructions..."
              value={form.note}
              onChange={e => set('note', e.target.value)}
              rows={3}
              style={{ resize: 'vertical', fontFamily: 'inherit', fontSize: '0.84rem' }}
            />
          </Field>

          {/* Linked Shipments (edit only) */}
          {isEdit && !isCustomer && (
            <div>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>
                LINKED SHIPMENTS ({linkedShipments.length})
              </p>

              {/* Linked list */}
              {linkedShipments.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  {linkedShipments.map(s => (
                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8 }}>
                      <Ship size={13} style={{ color: '#22c55e', flexShrink: 0 }} />
                      <span style={{ fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: 700 }}>{s.containerNumber || 'No Container'}</span>
                      {s.vesselName && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>🚢 {s.vesselName}</span>}
                      <span style={{ fontSize: '0.72rem', color: '#22c55e', marginLeft: 'auto', fontWeight: 600 }}>{s.status}</span>
                      <button
                        type="button"
                        onClick={() => handleUnlinkShipment(s.id)}
                        disabled={linking}
                        title="Unlink from order"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.6)', padding: 2, flexShrink: 0 }}
                      >
                        <Unlink size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Link new */}
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="ui-select"
                  value={linkShipmentId}
                  onChange={e => setLinkShipmentId(e.target.value)}
                  style={{ flex: 1, fontSize: '0.82rem' }}
                >
                  <option value="">-- Select unlinked container --</option>
                  {availableShipments.map(s => (
                    <option key={s.id} value={s.id}>
                      {[s.containerNumber || 'No Container', s.vesselName, s.status].filter(Boolean).join(' · ')}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-glass"
                  disabled={!linkShipmentId || linking}
                  onClick={handleLinkShipment}
                  style={{ fontSize: '0.8rem', flexShrink: 0 }}
                >
                  {linking ? <Loader2 size={14} className="animate-spin" /> : <><Link2 size={14} /> Link</>}
                </button>
              </div>
              {availableShipments.length === 0 && linkedShipments.length === 0 && (
                <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  No unlinked shipments available. Create a shipment first, then link it here.
                </div>
              )}
            </div>
          )}

          {/* History (edit only) */}
          {isEdit && initialData.activities?.length > 0 && (
            <div>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>
                HISTORY
              </p>
              <div style={{ maxHeight: 220, overflowY: 'auto', borderLeft: '2px solid rgba(255,107,0,0.25)', paddingLeft: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {initialData.activities.map(a => (
                  <div key={a.id} style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: -19, top: 5, width: 8, height: 8, borderRadius: '50%', background: 'var(--orange-primary)' }} />
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      {a.action}
                      {a.detail && <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> — {a.detail}</span>}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 1 }}>
                      {new Date(a.createdAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      {' · '}<span style={{ color: 'var(--orange-primary)' }}>{a.userName}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, paddingTop: 8 }}>
            <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={submitting}>
              {submitting ? <><Loader2 className="animate-spin" size={18} /> Saving...</> : isEdit ? 'Update Order' : 'Create Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderModal;
