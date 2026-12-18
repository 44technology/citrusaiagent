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
  comments: txt(b.comments),
});

const scope = (req) => (req.companyId ? { companyId: req.companyId } : {});

export const getFollowUps = async (req, res) => {
  try {
    res.json(await prisma.followUp.findMany({ where: scope(req), orderBy: { updatedAt: 'desc' } }));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const createFollowUp = async (req, res) => {
  try {
    const data = fields(req.body);
    if (!data.company) return res.status(400).json({ error: 'Company is required' });
    const row = await prisma.followUp.create({
      data: { ...data, companyId: req.companyId || null, createdBy: req.user?.username || null, updatedBy: req.user?.username || null },
    });
    res.status(201).json(row);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const updateFollowUp = async (req, res) => {
  try {
    const existing = await prisma.followUp.findFirst({ where: { id: req.params.id, ...scope(req) }, select: { id: true } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const data = fields(req.body);
    if (!data.company) return res.status(400).json({ error: 'Company is required' });
    res.json(await prisma.followUp.update({ where: { id: existing.id }, data: { ...data, updatedBy: req.user?.username || null } }));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

export const deleteFollowUp = async (req, res) => {
  try {
    const existing = await prisma.followUp.findFirst({ where: { id: req.params.id, ...scope(req) }, select: { id: true } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    await prisma.followUp.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
