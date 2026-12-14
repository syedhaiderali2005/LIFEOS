import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Resource from '../models/Resource.js';
import ResourceRelation from '../models/ResourceRelation.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

const types = ['task','goal','project','event','habit','note','memory','document','learning','career','wellness','finance'];
const statuses = ['planned','in_progress','completed','paused','cancelled'];
const priorities = ['low','medium','high','urgent'];
const schema = z.object({
  type: z.enum(types),
  title: z.string().trim().min(1).max(180),
  description: z.string().max(5000).optional(),
  status: z.enum(statuses).optional(),
  priority: z.enum(priorities).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

// All queries are scoped to the authenticated user.
r.get('/stats', async (req, res, next) => {
  try {
    const rows = await Resource.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.userId) } },
      { $group: { _id: null, total: { $sum: 1 }, planned: { $sum: { $cond: [{ $eq: ['$status','planned'] },1,0] } }, inProgress: { $sum: { $cond: [{ $eq: ['$status','in_progress'] },1,0] } }, completed: { $sum: { $cond: [{ $eq: ['$status','completed'] },1,0] } }, overdue: { $sum: { $cond: [{ $and: [{ $ne: ['$dueDate',null] }, { $lt: ['$dueDate',new Date()] }, { $ne: ['$status','completed'] }] },1,0] } } } }
    ]);
    res.json({ stats: rows[0] || { total: 0, planned: 0, inProgress: 0, completed: 0, overdue: 0 } });
  } catch (e) { next(e); }
});

r.get('/', async (req, res, next) => {
  try {
    const filter = { userId: req.userId };
    if (req.query.type && types.includes(req.query.type)) filter.type = req.query.type;
    if (req.query.status && statuses.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.priority && priorities.includes(req.query.priority)) filter.priority = req.query.priority;
    if (req.query.q) filter.$or = [
      { title: { $regex: String(req.query.q).slice(0,100), $options: 'i' } },
      { description: { $regex: String(req.query.q).slice(0,100), $options: 'i' } }
    ];
    if (req.query.from || req.query.to) {
      filter.dueDate = {};
      if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) filter.dueDate.$gte = new Date(req.query.from);
      if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) filter.dueDate.$lte = new Date(req.query.to);
    }
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '100', 10) || 100));
    const sort = req.query.sort === 'dueDate' ? { dueDate: 1, createdAt: -1 } : { createdAt: -1 };
    const [items, total] = await Promise.all([
      Resource.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Resource.countDocuments(filter)
    ]);
    res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

r.post('/', async (req, res, next) => {
  try {
    const p = schema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Invalid resource data', details: p.error.flatten() });
    const data = { ...p.data, userId: req.userId };
    if (data.dueDate !== undefined) data.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    const item = await Resource.create(data);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

r.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid resource ID' });
    const p = schema.partial().safeParse(req.body);
    if (!p.success || Object.keys(p.data || {}).length === 0) return res.status(400).json({ error: 'Invalid or empty update data', details: p.success ? undefined : p.error.flatten() });
    const update = { ...p.data };
    if (update.dueDate !== undefined) update.dueDate = update.dueDate ? new Date(update.dueDate) : null;
    const item = await Resource.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, { $set: update }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: 'Resource not found' });
    res.json({ item });
  } catch (e) { next(e); }
});

r.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid resource ID' });
    const item = await Resource.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!item) return res.status(404).json({ error: 'Resource not found' });
    await ResourceRelation.deleteMany({
      userId: req.userId,
      $or: [{ sourceResourceId: item._id }, { targetResourceId: item._id }]
    });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default r;
