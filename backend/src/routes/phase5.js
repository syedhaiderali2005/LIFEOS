import { Router } from 'express';
import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Phase5Entry from '../models/Phase5Entry.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const domains = ['finance', 'education', 'career', 'wellness', 'family', 'documents', 'knowledge', 'journal'];
const statuses = ['planned', 'in_progress', 'completed', 'paused', 'cancelled'];
const isoDate = z.string().datetime().optional().nullable();
const nonEmpty = z.string().trim().min(1).max(180);
const metadataSchemas = {
  finance: z.object({ direction: z.enum(['income', 'expense']), amount: z.number().finite().positive().max(1_000_000_000_000), currency: z.enum(['PKR', 'USD']), category: z.string().trim().min(1).max(80), occurredAt: isoDate, recurring: z.boolean().optional().default(false) }).strict(),
  education: z.object({ institution: z.string().max(180).optional().default(''), progress: z.number().min(0).max(100).optional().default(0), hoursPerWeek: z.number().min(0).max(168).optional().default(0), targetDate: isoDate, resourceUrl: z.string().url().max(1000).optional().or(z.literal('')) }).strict(),
  career: z.object({ recordType: z.enum(['goal', 'skill', 'application', 'milestone']).default('goal'), company: z.string().max(180).optional().default(''), role: z.string().max(180).optional().default(''), stage: z.enum(['research', 'applied', 'interview', 'offer', 'rejected', 'in_progress', 'completed']).optional().default('in_progress'), skillLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional().or(z.literal('')) }).strict(),
  wellness: z.object({ metric: z.enum(['activity', 'sleep', 'water', 'mood', 'routine', 'other']), value: z.number().finite().min(0).max(100000).optional(), unit: z.string().max(40).optional().default(''), recordedAt: isoDate }).strict(),
  family: z.object({ relationship: z.string().trim().min(1).max(80), eventDate: isoDate, reminderDate: isoDate, contactEmail: z.string().email().max(254).optional().or(z.literal('')) }).strict(),
  knowledge: z.object({ category: z.string().trim().min(1).max(80), tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]), sourceUrl: z.string().url().max(1000).optional().or(z.literal('')) }).strict(),
  journal: z.object({ mood: z.enum(['great', 'good', 'okay', 'low', 'stressed']).optional().or(z.literal('')), entryDate: isoDate, tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]), isPrivate: z.boolean().optional().default(true) }).strict()
};
const baseSchema = z.object({
  title: nonEmpty,
  description: z.string().max(10000).optional().default(''),
  status: z.enum(statuses).optional().default('planned'),
  dueDate: isoDate,
  metadata: z.record(z.string(), z.unknown()).optional().default({})
}).strict();

function escapeRegex(value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function parseEntry(domain, input, partial = false) {
  if (domain === 'documents') return { success: false, error: { flatten: () => ({ formErrors: ['Use the secure document upload endpoint for documents.'], fieldErrors: {} }) } };
  const base = partial ? baseSchema.partial() : baseSchema;
  const parsed = base.safeParse(input);
  if (!parsed.success) return parsed;
  if (parsed.data.metadata !== undefined) {
    const metaSchema = metadataSchemas[domain];
    if (metaSchema) {
      const meta = metaSchema.safeParse(parsed.data.metadata);
      if (!meta.success) return meta;
      parsed.data.metadata = meta.data;
    }
  }
  return parsed;
}

router.get('/documents/:id/download', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid document ID' });
    const doc = await Phase5Entry.findOne({ _id: req.params.id, userId: req.userId, domain: 'documents' }).select('+fileData');
    if (!doc || !doc.fileData) return res.status(404).json({ error: 'Document not found' });
    const safeName = String(doc.fileName || 'document').replace(/[\r\n"\\]/g, '_');
    res.setHeader('Content-Type', doc.contentType || 'application/octet-stream');
    res.setHeader('Content-Length', doc.fileSize || doc.fileData.length);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(doc.fileData);
  } catch (error) { return next(error); }
});

router.post('/documents/upload', express.raw({ type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'], limit: '8mb' }), async (req, res, next) => {
  try {
    const mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const allowed = new Set(['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']);
    if (!allowed.has(mimeType)) return res.status(415).json({ error: 'Only PDF, DOCX and TXT files are supported.' });
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ error: 'Choose a non-empty document to upload.' });
    if (req.body.length > 8 * 1024 * 1024) return res.status(413).json({ error: 'Document exceeds the 8 MB limit.' });
    const rawName = String(req.query.title || 'Untitled document').slice(0, 180);
    const fileName = String(req.headers['x-file-name'] || rawName).replace(/[\r\n"\\/]/g, '_').slice(0, 255);
    const lowerName = fileName.toLowerCase();
    const extensionMatches = (mimeType === 'application/pdf' && lowerName.endsWith('.pdf')) ||
      (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && lowerName.endsWith('.docx')) ||
      (mimeType === 'text/plain' && lowerName.endsWith('.txt'));
    if (!extensionMatches) return res.status(415).json({ error: 'File extension does not match its content type.' });
    if (mimeType === 'application/pdf' && req.body.subarray(0, 5).toString('ascii') !== '%PDF-') return res.status(415).json({ error: 'The uploaded file is not a valid PDF header.' });
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && !(req.body[0] === 0x50 && req.body[1] === 0x4b)) return res.status(415).json({ error: 'The uploaded file is not a valid DOCX container.' });
    if (mimeType === 'text/plain' && req.body.includes(0)) return res.status(415).json({ error: 'Binary content is not accepted as a text document.' });
    const item = await Phase5Entry.create({
      userId: req.userId, domain: 'documents', title: rawName.replace(/\.[^.]+$/, '') || 'Untitled document',
      description: '', status: 'completed', metadata: { uploadedAt: new Date().toISOString() },
      fileData: req.body, fileName, contentType: mimeType, fileSize: req.body.length
    });
    return res.status(201).json({ item: { _id: item._id, domain: item.domain, title: item.title, fileName: item.fileName, contentType: item.contentType, fileSize: item.fileSize, createdAt: item.createdAt } });
  } catch (error) { return next(error); }
});

router.get('/:domain', async (req, res, next) => {
  try {
    const { domain } = req.params;
    if (!domains.includes(domain)) return res.status(404).json({ error: 'Unknown Phase 5 domain.' });
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '50', 10) || 50));
    const filter = { userId: req.userId, domain };
    if (req.query.q) filter.$or = [{ title: { $regex: escapeRegex(String(req.query.q).slice(0, 100)), $options: 'i' } }, { description: { $regex: escapeRegex(String(req.query.q).slice(0, 100)), $options: 'i' } }];
    const [items, total] = await Promise.all([
      Phase5Entry.find(filter).select('-fileData').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Phase5Entry.countDocuments(filter)
    ]);
    return res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
});

router.post('/:domain', async (req, res, next) => {
  try {
    const { domain } = req.params;
    if (!domains.includes(domain)) return res.status(404).json({ error: 'Unknown Phase 5 domain.' });
    const parsed = parseEntry(domain, req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid entry data', details: parsed.error.flatten() });
    const data = { ...parsed.data, userId: req.userId, domain };
    if (data.dueDate) data.dueDate = new Date(data.dueDate);
    const item = await Phase5Entry.create(data);
    return res.status(201).json({ item });
  } catch (error) { return next(error); }
});

router.patch('/:domain/:id', async (req, res, next) => {
  try {
    const { domain } = req.params;
    if (!domains.includes(domain)) return res.status(404).json({ error: 'Unknown Phase 5 domain.' });
    if (domain === 'documents') return res.status(405).json({ error: 'Document file metadata is read-only in this release.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid entry ID' });
    const parsed = parseEntry(domain, req.body, true);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) return res.status(400).json({ error: 'Invalid or empty update data', details: parsed.success ? undefined : parsed.error.flatten() });
    const update = { ...parsed.data };
    if (update.dueDate !== undefined) update.dueDate = update.dueDate ? new Date(update.dueDate) : null;
    const item = await Phase5Entry.findOneAndUpdate({ _id: req.params.id, userId: req.userId, domain }, { $set: update }, { new: true, runValidators: true }).select('-fileData');
    if (!item) return res.status(404).json({ error: 'Entry not found' });
    return res.json({ item });
  } catch (error) { return next(error); }
});

router.delete('/:domain/:id', async (req, res, next) => {
  try {
    const { domain } = req.params;
    if (!domains.includes(domain)) return res.status(404).json({ error: 'Unknown Phase 5 domain.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid entry ID' });
    const item = await Phase5Entry.findOneAndDelete({ _id: req.params.id, userId: req.userId, domain });
    if (!item) return res.status(404).json({ error: 'Entry not found' });
    return res.json({ success: true });
  } catch (error) { return next(error); }
});

export { domains, metadataSchemas };
export default router;
