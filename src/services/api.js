const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('citrus_token');
}

export function getCompany() {
  try {
    return JSON.parse(localStorage.getItem('citrus_company') || 'null');
  } catch { return null; }
}

async function request(url, options = {}) {
  const token   = getToken();
  const company = getCompany();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  if (token)          headers['Authorization'] = `Bearer ${token}`;
  if (company?.id)    headers['X-Company-Id']  = company.id;

  const res = await fetch(`${API_BASE}${url}`, {
    headers,
    ...options
  });

  // If unauthorized, redirect to login
  if (res.status === 401) {
    localStorage.removeItem('citrus_token');
    localStorage.removeItem('citrus_user');
    window.location.reload();
    throw new Error('Session expired');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || 'API request failed');
  }
  return res.json();
}

// ─── Contacts ────────────────────────────────────────
export const contactsApi = {
  getAll: (type) => request(`/contacts${type ? `?type=${type}` : ''}`),
  getPersons: (id)           => request(`/contacts/${id}/persons`),
  createPerson: (id, data)   => request(`/contacts/${id}/persons`, { method: 'POST', body: JSON.stringify(data) }),
  updatePerson: (id, pid, data) => request(`/contacts/${id}/persons/${pid}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deletePerson: (id, pid)    => request(`/contacts/${id}/persons/${pid}`, { method: 'DELETE' }),
  getOne: (id) => request(`/contacts/${id}`),
  create: (data) => request('/contacts', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/contacts/${id}`, { method: 'DELETE' }),
  promote: (id) => request(`/contacts/${id}/promote`, { method: 'POST' }),
  importLeads: (rows, type) => request('/contacts/import-leads', { method: 'POST', body: JSON.stringify({ rows, type }) }),
  addNote: (id, text, isSystem = false) =>
    request(`/contacts/${id}/notes`, { method: 'POST', body: JSON.stringify({ text, isSystem }) }),
  getNotes: (id) => request(`/contacts/${id}/notes`),
  assignByCity: (city, userId, type) => request('/contacts/assign-by-city', { method: 'PATCH', body: JSON.stringify({ city, userId, type }) }),
};

// ─── Upload ──────────────────────────────────────────
export const uploadApi = {
  excel: async (file) => {
    const token   = getToken();
    const company = getCompany();
    const formData = new FormData();
    formData.append('file', file);
    const headers = {};
    if (token)       headers['Authorization'] = `Bearer ${token}`;
    if (company?.id) headers['X-Company-Id']  = company.id;
    const res = await fetch(`${API_BASE}/upload`, { method: 'POST', body: formData, headers });
    if (res.status === 401) {
      localStorage.removeItem('citrus_token');
      window.location.reload();
      throw new Error('Session expired');
    }
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  }
};

// ─── Campaigns ───────────────────────────────────────
export const campaignApi = {
  startCall: (contactId, settings) =>
    request('/campaigns/call', { method: 'POST', body: JSON.stringify({ contactId, settings }) }),
  startBulk: (contactIds, settings) =>
    request('/campaigns/bulk', { method: 'POST', body: JSON.stringify({ contactIds, settings }) }),
  getStatus: (callId) => request(`/campaigns/status/${callId}`),
};

// ─── Shipments ───────────────────────────────────────
export const shipmentsApi = {
  getAll: () => request('/shipments'),
  getByContact: (contactId) => request(`/shipments/contact/${contactId}`),
  getOne: (id) => request(`/shipments/${id}`),
  create: (data) => request('/shipments', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/shipments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/shipments/${id}`, { method: 'DELETE' }),
  import: (rows) => request('/shipments/import', { method: 'POST', body: JSON.stringify({ rows }) }),
  // Journey events
  getEvents: (id) => request(`/shipments/${id}/events`),
  createEvent: (id, data) => request(`/shipments/${id}/events`, { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id, eventId, data) => request(`/shipments/${id}/events/${eventId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteEvent: (id, eventId) => request(`/shipments/${id}/events/${eventId}`, { method: 'DELETE' }),
  // Expenses & Revenue
  getExpenses: (id) => request(`/shipments/${id}/expenses`),
  createExpense: (id, data) => request(`/shipments/${id}/expenses`, { method: 'POST', body: JSON.stringify(data) }),
  updateExpense: (id, expenseId, data) => request(`/shipments/${id}/expenses/${expenseId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteExpense: (id, expenseId) => request(`/shipments/${id}/expenses/${expenseId}`, { method: 'DELETE' }),
  // Vessel ETA sync
  getByVessel: (vesselName, excludeId) => request(`/shipments/by-vessel?vesselName=${encodeURIComponent(vesselName)}&excludeId=${excludeId || ''}`),
  syncVesselEta: (vesselName, vesselEta, excludeId) => request('/shipments/sync-vessel-eta', { method: 'POST', body: JSON.stringify({ vesselName, vesselEta, excludeId }) }),
};
// ─── Orders ──────────────────────────────────────────
export const ordersApi = {
  getAll: () => request('/orders'),
  getByContact: (contactId) => request(`/orders/contact/${contactId}`),
  getOne: (id) => request(`/orders/${id}`),
  create: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/orders/${id}`, { method: 'DELETE' }),
  assignRefId: (id) => request(`/orders/${id}/assign-ref-id`, { method: 'POST' }),
};

// ─── Accounting ──────────────────────────────────────
export const accountingApi = {
  // Purchase Orders
  getAllPOs: () => request('/accounting/purchase-orders'),
  createPO: (data) => request('/accounting/purchase-orders', { method: 'POST', body: JSON.stringify(data) }),
  updatePO: (id, data) => request(`/accounting/purchase-orders/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  
  // Invoices
  getAllInvoices: () => request('/accounting/invoices'),
  createInvoice: (data) => request('/accounting/invoices', { method: 'POST', body: JSON.stringify(data) }),
  updateInvoice: (id, data) => request(`/accounting/invoices/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteInvoice: (id) => request(`/accounting/invoices/${id}`, { method: 'DELETE' }),
  
  // Actions
  convertToInvoice: (orderId) => request(`/accounting/convert-to-invoice/${orderId}`, { method: 'POST' }),
};

// ─── Users ───────────────────────────────────────────
export const usersApi = {
  getAll: () => request('/users'),
  create: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateRole: (id, role) => request(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  delete: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  changePassword: (currentPassword, newPassword) => request('/users/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
};

// ─── Customer Programs ───────────────────────────────
export const customerProgramsApi = {
  getByContact: (contactId) => request(`/customer-programs/contact/${contactId}`),
  create: (data) => request('/customer-programs', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/customer-programs/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/customer-programs/${id}`, { method: 'DELETE' }),
};

// ─── Follow-up tracker (admin only) ──────────────────
export const priceListsApi = {
  getAll: (market) => request(`/price-lists?market=${encodeURIComponent(market)}`),
  create: (data) => request('/price-lists', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/price-lists/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => request(`/price-lists/${id}`, { method: 'DELETE' }),
};

export const followUpsApi = {
  getAll: () => request('/follow-ups'),
  create: (data) => request('/follow-ups', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/follow-ups/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/follow-ups/${id}`, { method: 'DELETE' }),
  getByContact: (contactId) => request(`/follow-ups/by-contact/${contactId}`),
  getComments: (id) => request(`/follow-ups/${id}/comments`),
  addComment: (id, text, date) => request(`/follow-ups/${id}/comments`, { method: 'POST', body: JSON.stringify({ text, date }) }),
  updateComment: (id, cid, data) => request(`/follow-ups/${id}/comments/${cid}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteComment: (id, cid) => request(`/follow-ups/${id}/comments/${cid}`, { method: 'DELETE' }),
};

// ─── FX rates (USD per 1 unit of EUR/CAD) ────────────
export const fxApi = {
  rate: (currency, date) => request(`/fx/rate?currency=${encodeURIComponent(currency)}${date ? `&date=${date}` : ''}`),
};

// ─── Carriers (Trucking + Shipping Lines) ────────────
export const carriersApi = {
  getAll: () => request('/carriers'),
  create: (data) => request('/carriers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/carriers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/carriers/${id}`, { method: 'DELETE' }),
};

// ─── Account of Sale ─────────────────────────────────
export const aosApi = {
  getAll: () => request('/aos'),
  getByShipment: (shipmentId) => request(`/aos/by-shipment/${shipmentId}`),
  save: (shipmentId, data) => request(`/aos/by-shipment/${shipmentId}`, { method: 'POST', body: JSON.stringify(data) }),
  delete: (id) => request(`/aos/${id}`, { method: 'DELETE' }),
};

// ─── Ports / Locations ───────────────────────────────
export const portsApi = {
  getAll: () => request('/ports'),
  create: (name) => request('/ports', { method: 'POST', body: JSON.stringify({ name }) }),
  delete: (id) => request(`/ports/${id}`, { method: 'DELETE' }),
};

// ─── Vendor Packages ─────────────────────────────────
export const vendorPackagesApi = {
  getAll: (growerId) => request(`/vendor-packages${growerId ? `?growerId=${growerId}` : ''}`),
  create: (data) => request('/vendor-packages', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/vendor-packages/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/vendor-packages/${id}`, { method: 'DELETE' }),
};

// ─── Payments ────────────────────────────────────────
export const paymentsApi = {
  getByInvoice: (invoiceId) => request(`/payments/invoice/${invoiceId}`),
  create: (invoiceId, data) =>
    request(`/payments/invoice/${invoiceId}`, { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/payments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/payments/${id}`, { method: 'DELETE' }),
};

// ─── Order Requests (customer self-service order links) ─
export const orderRequestsApi = {
  getAll: () => request('/order-requests'),
  create: (data) => request('/order-requests', { method: 'POST', body: JSON.stringify(data) }),
  approve: (id) => request(`/order-requests/${id}/approve`, { method: 'POST' }),
  reject: (id, reason) => request(`/order-requests/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  delete: (id) => request(`/order-requests/${id}`, { method: 'DELETE' }),
};

// Public — reached via the token link, no login. Plain fetch: no auth header,
// no company header, and errors are surfaced the same way request() does.
async function publicRequest(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || 'Request failed');
  }
  return res.json();
}
export const publicOrderRequestApi = {
  get: (token) => publicRequest(`/public/order-requests/${token}`),
  submit: (token, data) => publicRequest(`/public/order-requests/${token}/submit`, { method: 'POST', body: JSON.stringify(data) }),
};

// ─── Products (catalog + quarterly sourcing program) ─
export const productsApi = {
  getAll: () => request('/products'),
  create: (name) => request('/products', { method: 'POST', body: JSON.stringify({ name }) }),
  update: (id, name) => request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  delete: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  createVariety: (productId, data) => request(`/products/${productId}/varieties`, { method: 'POST', body: JSON.stringify(data) }),
  updateVariety: (id, data) => request(`/products/varieties/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteVariety: (id) => request(`/products/varieties/${id}`, { method: 'DELETE' }),
  createSource: (varietyId, data) => request(`/products/varieties/${varietyId}/sources`, { method: 'POST', body: JSON.stringify(data) }),
  updateSource: (id, data) => request(`/products/sources/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteSource: (id) => request(`/products/sources/${id}`, { method: 'DELETE' }),
};

// ─── Documents ───────────────────────────────────────
export const documentsApi = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
    ).toString();
    return request(`/documents${params ? `?${params}` : ''}`);
  },
  upload: async (file, meta = {}) => {
    const token   = getToken();
    const company = getCompany();
    const formData = new FormData();
    formData.append('file', file);
    Object.entries(meta).forEach(([k, v]) => { if (v) formData.append(k, v); });
    const headers = {};
    if (token)       headers['Authorization'] = `Bearer ${token}`;
    if (company?.id) headers['X-Company-Id']  = company.id;
    const res = await fetch(`${API_BASE}/documents`, { method: 'POST', body: formData, headers });
    if (res.status === 401) {
      localStorage.removeItem('citrus_token');
      window.location.reload();
      throw new Error('Session expired');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json();
  },
  update: (id, data) => request(`/documents/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
};

// ─── Email ────────────────────────────────────────────
export const emailApi = {
  getSettings:    ()     => request('/email/settings'),
  saveSettings:   (data) => request('/email/settings', { method: 'POST', body: JSON.stringify(data) }),
  send:           (data) => request('/email/send',     { method: 'POST', body: JSON.stringify(data) }),
  sendToPersons:  (data) => request('/email/send',     { method: 'POST', body: JSON.stringify(data) }),
  test:           ()     => request('/email/test',     { method: 'POST' }),
};
