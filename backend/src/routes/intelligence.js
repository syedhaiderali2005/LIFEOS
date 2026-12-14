import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Resource from '../models/Resource.js';
import ResourceRelation, { relationTypes } from '../models/ResourceRelation.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

const relationInput = z.object({
  sourceResourceId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid source resource ID.'),
  targetResourceId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid target resource ID.'),
  relationType: z.enum(relationTypes),
  note: z.string().trim().max(300).optional().default('')
});

function publicRelation(relation, resourceById = new Map()) {
  const sourceId = String(relation.sourceResourceId);
  const targetId = String(relation.targetResourceId);
  return {
    id: String(relation._id),
    sourceId,
    targetId,
    sourceTitle: resourceById.get(sourceId)?.title || 'Workspace item',
    targetTitle: resourceById.get(targetId)?.title || 'Workspace item',
    relationType: relation.relationType,
    note: relation.note || '',
    createdAt: relation.createdAt,
    updatedAt: relation.updatedAt
  };
}

// A user's graph is assembled only from that user's saved resources and explicit links.
r.get('/graph', async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit || '200', 10) || 200));
    const [resources, totalNodes] = await Promise.all([
      Resource.find({ userId: req.userId })
        .select('type title description status priority dueDate updatedAt createdAt')
        .sort({ updatedAt: -1 })
        .limit(limit)
        .lean(),
      Resource.countDocuments({ userId: req.userId })
    ]);

    const ids = resources.map((item) => item._id);
    const resourceById = new Map(resources.map((item) => [String(item._id), item]));
    const relations = ids.length
      ? await ResourceRelation.find({
          userId: req.userId,
          sourceResourceId: { $in: ids },
          targetResourceId: { $in: ids }
        }).sort({ createdAt: -1 }).limit(500).lean()
      : [];

    res.json({
      graph: {
        nodes: resources.map((item) => ({
          id: String(item._id),
          type: item.type,
          title: item.title,
          status: item.status,
          priority: item.priority,
          dueDate: item.dueDate,
          updatedAt: item.updatedAt
        })),
        edges: relations.map((relation) => publicRelation(relation, resourceById)),
        meta: {
          totalNodes,
          returnedNodes: resources.length,
          totalEdges: relations.length,
          nodeLimit: limit,
          truncated: totalNodes > resources.length
        }
      }
    });
  } catch (error) { next(error); }
});

r.post('/relations', async (req, res, next) => {
  try {
    const parsed = relationInput.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid relationship data.', details: parsed.error.flatten() });
    }
    const { sourceResourceId, targetResourceId, relationType, note } = parsed.data;
    if (sourceResourceId === targetResourceId) {
      return res.status(400).json({ error: 'A resource cannot be related to itself.', code: 'SELF_RELATION' });
    }

    const resources = await Resource.find({
      userId: req.userId,
      _id: { $in: [sourceResourceId, targetResourceId] }
    }).select('_id title').lean();
    if (resources.length !== 2) {
      return res.status(404).json({ error: 'One or both resources were not found in your workspace.' });
    }

    const existing = await ResourceRelation.findOne({
      userId: req.userId,
      sourceResourceId,
      targetResourceId,
      relationType
    }).lean();
    if (existing) {
      return res.status(409).json({ error: 'This relationship already exists.', code: 'RELATION_EXISTS' });
    }

    const relation = await ResourceRelation.create({
      userId: req.userId,
      sourceResourceId,
      targetResourceId,
      relationType,
      note
    });
    const resourceById = new Map(resources.map((item) => [String(item._id), item]));
    res.status(201).json({ relation: publicRelation(relation.toObject(), resourceById) });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ error: 'This relationship already exists.', code: 'RELATION_EXISTS' });
    }
    next(error);
  }
});

r.delete('/relations/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid relationship ID.' });
    }
    const relation = await ResourceRelation.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!relation) return res.status(404).json({ error: 'Relationship not found.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

export default r;
