import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const txt = (v, max = 4000) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const fields = (b) => ({
  region: txt(b.region, 100),
  company: txt(b.company, 200),
  commodity: txt(b.commodity, 200),
  blueBook: b.blueBook === '' || b.blueBook == null || Number.isNaN(parseInt(b.blueBook, 10)) ? null : parseInt(b.blueBook, 10),
  contactName: txt(b.contactName, 200),
  email: txt(b.email, 200),
  phone: txt(b.phone, 100),
  notes: txt(b.notes),
});

// Optional YYYY-MM-DD from the user; today (or invalid / future) -> now.
const commentDate = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date();
  const d = new Date(`${v}T12:00:00`);
  const now = new Date();
  if (Number.isNaN(d.getTime()) || d > now || d.toDateString() === now.toDateString()) return now;
  return d;
};

const STAGES = ['Prospecting', 'Interested', 'Offer sent', 'Won', 'Lost'];
const contactInclude = { contact: { select: { id: true, name: true, type: true } } };

// Linked contact must exist in the same portal company
const resolveContactId = async (req, v) => {
  if (v === undefined) return undefined;          // not sent -> leave as is
  if (!v) return null;                            // cleared
  const c = await prisma.contact.findFirst({ where: { id: String(v), ...(req.companyId ? { companyId: req.companyId } : {}) }, select: { id: true } });
  if (!c) throw Object.assign(new Error('Linked contact not found'), { status: 400 });
  return c.id;
};

const scope = (req) => (req.companyId ? { companyId: req.companyId } : {});

export const getFollowUps = async (req, res) => {
  try {
    res.json(await prisma.followUp.findMany({
      where: scope(req),
      orderBy: { updatedAt: 'desc' },
      include: { history: { orderBy: { createdAt: 'desc' }, take: 3 }, ...contactInclude }, // newest 3 comments for the table
    }));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const createFollowUp = async (req, res) => {
  try {
    const data = fields(req.body);
    if (!data.company) return res.status(400).json({ error: 'Company is required' });
    const first = txt(req.body.comments);
    const contactId = await resolveContactId(req, req.body.contactId);
    const stage = STAGES.includes(req.body.stage) ? req.body.stage : 'Prospecting';
    const who = req.user?.username || null;
    const row = await prisma.followUp.create({
      data: {
        ...data, stage, contactId: contactId || null, comments: first, companyId: req.companyId || null, createdBy: who, updatedBy: who,
        ...(first ? { history: { create: { text: first, author: who, createdAt: commentDate(req.body.commentDate) } } } : {}),
      },
    });
    res.status(201).json(await prisma.followUp.findUnique({ where: { id: row.id }, include: { history: { orderBy: { createdAt: 'desc' }, take: 3 }, ...contactInclude } }));
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

export const updateFollowUp = async (req, res) => {
  try {
    const existing = await prisma.followUp.findFirst({ where: { id: req.params.id, ...scope(req) }, select: { id: true } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const data = fields(req.body);
    if (!data.company) return res.status(400).json({ error: 'Company is required' });
    const extra = {};
    const contactId = await resolveContactId(req, req.body.contactId);
    if (contactId !== undefined) extra.contactId = contactId;
    if (req.body.stage !== undefined) {
      if (!STAGES.includes(req.body.stage)) return res.status(400).json({ error: 'Invalid stage' });
      extra.stage = req.body.stage;
    }
    res.json(await prisma.followUp.update({
      where: { id: existing.id },
      data: { ...data, ...extra, updatedBy: req.user?.username || null },
      include: { history: { orderBy: { createdAt: 'desc' }, take: 3 }, ...contactInclude },
    }));
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

export const deleteFollowUp = async (req, res) => {
  try {
    const existing = await prisma.followUp.findFirst({ where: { id: req.params.id, ...scope(req) }, select: { id: true } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    await prisma.followUp.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// ── Comment history ─────────────────────────────────────────────────────────
const ownRow = (req) => prisma.followUp.findFirst({ where: { id: req.params.id, ...scope(req) }, select: { id: true } });

export const getComments = async (req, res) => {
  try {
    if (!(await ownRow(req))) return res.status(404).json({ error: 'Not found' });
    res.json(await prisma.followUpComment.findMany({ where: { followUpId: req.params.id }, orderBy: { createdAt: 'desc' } }));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const addComment = async (req, res) => {
  try {
    if (!(await ownRow(req))) return res.status(404).json({ error: 'Not found' });
    const text = txt(req.body.text);
    if (!text) return res.status(400).json({ error: 'Comment is empty' });
    const who = req.user?.username || null;
    const comment = await prisma.followUpComment.create({
      data: { followUpId: req.params.id, text, author: who, createdAt: commentDate(req.body.date) },
    });
    // "Latest comment" mirrors the newest entry by date (a back-dated entry may not be the newest)
    const latest = await prisma.followUpComment.findFirst({ where: { followUpId: req.params.id }, orderBy: { createdAt: 'desc' } });
    await prisma.followUp.update({ where: { id: req.params.id }, data: { comments: latest.text, updatedBy: who } });
    res.status(201).json(comment);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const deleteComment = async (req, res) => {
  try {
    if (!(await ownRow(req))) return res.status(404).json({ error: 'Not found' });
    const c = await prisma.followUpComment.findFirst({ where: { id: req.params.cid, followUpId: req.params.id }, select: { id: true } });
    if (!c) return res.status(404).json({ error: 'Not found' });
    await prisma.followUpComment.delete({ where: { id: c.id } });
    const latest = await prisma.followUpComment.findFirst({ where: { followUpId: req.params.id }, orderBy: { createdAt: 'desc' } });
    await prisma.followUp.update({ where: { id: req.params.id }, data: { comments: latest ? latest.text : null } });
    res.json({ ok: true, latest: latest ? latest.text : null });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// PATCH: change a comment's date and/or text (e.g. fix the date of an imported comment)
export const updateComment = async (req, res) => {
  try {
    if (!(await ownRow(req))) return res.status(404).json({ error: 'Not found' });
    const c = await prisma.followUpComment.findFirst({ where: { id: req.params.cid, followUpId: req.params.id }, select: { id: true } });
    if (!c) return res.status(404).json({ error: 'Not found' });
    const data = {};
    if (req.body.text !== undefined) {
      const text = txt(req.body.text);
      if (!text) return res.status(400).json({ error: 'Comment is empty' });
      data.text = text;
    }
    if (req.body.date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(req.body.date))) return res.status(400).json({ error: 'Invalid date' });
      const d = new Date(`${req.body.date}T12:00:00`);
      if (Number.isNaN(d.getTime()) || d > new Date()) return res.status(400).json({ error: 'Invalid date' });
      data.createdAt = d;
    }
    if (!Object.keys(data).length) return res.status(400).json({ error: 'Nothing to update' });
    await prisma.followUpComment.update({ where: { id: c.id }, data });
    const latest = await prisma.followUpComment.findFirst({ where: { followUpId: req.params.id }, orderBy: { createdAt: 'desc' } });
    await prisma.followUp.update({ where: { id: req.params.id }, data: { comments: latest ? latest.text : null, updatedBy: req.user?.username || null } });
    res.json({ ok: true, latest: latest ? latest.text : null });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/follow-ups/by-contact/:contactId — follow-ups (with full comment history) linked to one lead/customer
export const getByContact = async (req, res) => {
  try {
    res.json(await prisma.followUp.findMany({
      where: { contactId: req.params.contactId, ...scope(req) },
      orderBy: { updatedAt: 'desc' },
      include: { history: { orderBy: { createdAt: 'desc' } } },
    }));
  } catch (err) { res.status(500).json({ error: err.message }); }
};
