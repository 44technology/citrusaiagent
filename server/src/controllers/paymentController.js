import { PrismaClient } from '@prisma/client';
import { resolveUsd } from '../services/fx.js';
const prisma = new PrismaClient();

const recalcInvoiceStatus = async (invoiceId) => {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true }
  });
  if (!invoice) return;

  const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  let status = 'Unpaid';
  if (totalPaid >= invoice.amount) status = 'Paid';
  else if (totalPaid > 0) status = 'Partial';

  await prisma.invoice.update({ where: { id: invoiceId }, data: { status } });
};

export const getPaymentsByInvoice = async (req, res) => {
  const { invoiceId } = req.params;
  try {
    const payments = await prisma.payment.findMany({
      where: { invoiceId },
      orderBy: { paidAt: 'desc' }
    });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createPayment = async (req, res) => {
  const { invoiceId } = req.params;
  const { amount, method, reference, notes, paidAt, fxRate } = req.body;
  try {
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    // A payment is always in the invoice's currency; its USD value uses the rate on the payment date.
    const usd = await resolveUsd({ amount: parseFloat(amount), currency: invoice.currency, fxRate, date: paidAt || new Date() });

    const payment = await prisma.payment.create({
      data: {
        invoiceId,
        amount: parseFloat(amount),
        ...usd,
        method: method || 'Bank Transfer',
        reference: reference || null,
        notes: notes || null,
        paidAt: paidAt ? new Date(paidAt) : new Date()
      }
    });

    await recalcInvoiceStatus(invoiceId);
    res.status(201).json(payment);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const updatePayment = async (req, res) => {
  const { id } = req.params;
  const { amount, method, reference, notes, paidAt, fxRate } = req.body;
  try {
    const existing = await prisma.payment.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Payment not found' });

    const data = {};
    if (amount !== undefined) data.amount = parseFloat(amount);
    if (method !== undefined) data.method = method || 'Bank Transfer';
    if (reference !== undefined) data.reference = reference || null;
    if (notes !== undefined) data.notes = notes || null;
    if (paidAt !== undefined) data.paidAt = paidAt ? new Date(paidAt) : new Date();

    if (amount !== undefined || paidAt !== undefined || fxRate !== undefined) {
      const dateChanged = data.paidAt && data.paidAt.toISOString().slice(0, 10) !== existing.paidAt.toISOString().slice(0, 10);
      Object.assign(data, await resolveUsd({
        amount: data.amount ?? existing.amount,
        currency: existing.currency,
        fxRate: fxRate !== undefined ? fxRate : (dateChanged ? undefined : existing.fxRate),
        date: data.paidAt || existing.paidAt,
      }));
    }
    const payment = await prisma.payment.update({ where: { id }, data });
    await recalcInvoiceStatus(payment.invoiceId);
    res.json(payment);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

export const deletePayment = async (req, res) => {
  const { id } = req.params;
  try {
    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    await prisma.payment.delete({ where: { id } });
    await recalcInvoiceStatus(payment.invoiceId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
