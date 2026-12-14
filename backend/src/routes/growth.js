import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import GrowthEntry from '../models/GrowthEntry.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
const schema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().max(5000).optional().default(''),
  kind: z.enum(['skill', 'learning', 'opportunity']),
  status: z.enum(['planned', 'in_progress', 'completed', 'paused']).optional().default('planned'),
  progress: z.number().finite().min(0).max(100).optional().default(0),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  targetDate: z.string().datetime().nullable().optional(),
  sourceUrl: z.string().url().max(1000).or(z.literal('')).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([])
}).strict();
const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res, next) => {
  try {
    const filter = { userId: req.userId };
    if (['skill', 'learning', 'opportunity'].includes(req.query.kind)) filter.kind = req.query.kind;
    if (req.query.q) {
      const q = escapeRegex(String(req.query.q).slice(0, 100));
      filter.$or = [{ title: { $regex: q, $options: 'i' } }, { description: { $regex: q, $options: 'i' } }, { tags: { $regex: q, $options: 'i' } }];
    }
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '100', 10) || 100));
    const items = await GrowthEntry.find(filter).sort({ updatedAt: -1 }).limit(limit).lean();
    return res.json({ items });
  } catch (error) { return next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid growth entry', details: parsed.error.flatten() });
    const data = { ...parsed.data, userId: req.userId, targetDate: parsed.data.targetDate ? new Date(parsed.data.targetDate) : null };
    const item = await GrowthEntry.create(data);
    return res.status(201).json({ item });
  } catch (error) { return next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid entry ID' });
    const parsed = schema.partial().safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) return res.status(400).json({ error: 'Invalid or empty growth update', details: parsed.success ? undefined : parsed.error.flatten() });
    const update = { ...parsed.data };
    if (update.targetDate !== undefined) update.targetDate = update.targetDate ? new Date(update.targetDate) : null;
    const item = await GrowthEntry.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, { $set: update }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: 'Growth entry not found' });
    return res.json({ item });
  } catch (error) { return next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid entry ID' });
    const item = await GrowthEntry.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!item) return res.status(404).json({ error: 'Growth entry not found' });
    return res.json({ success: true });
  } catch (error) { return next(error); }
});

export default router;
