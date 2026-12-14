import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Conversation from '../models/Conversation.js';
import Resource from '../models/Resource.js';
import { requireAuth } from '../middleware/auth.js';
import { generateAssistantResponse } from '../services/ai/provider.js';

const r = Router();
r.use(requireAuth);

const messageInput = z.object({
  content: z.string().trim().min(1).max(12000)
});
const resourceTypes = ['task','goal','project','event','habit','note','memory','document','learning','career','wellness','finance'];
const priorities = ['low','medium','high','urgent'];

function publicConversation(conversation) {
  return {
    id: String(conversation._id),
    title: conversation.title,
    messages: conversation.messages,
    proposals: conversation.proposals,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt
  };
}

r.get('/status', (req, res) => {
  const config = req.app.locals.config;
  res.json({
    enabled: Boolean(config.aiApiKey),
    provider: config.aiProvider || 'openai',
    model: config.aiModel || (config.aiProvider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini'),
    state: config.aiApiKey ? 'configured' : 'not_configured',
    message: config.aiApiKey
      ? 'AI provider credentials are configured. A successful chat request confirms connectivity.'
      : 'AI provider is not configured. Add AI_API_KEY to backend/.env.'
  });
});

r.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ userId: req.userId })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();
    res.json({ conversations });
  } catch (error) { next(error); }
});

r.post('/conversations', async (req, res, next) => {
  try {
    const conversation = await Conversation.create({ userId: req.userId, title: 'New conversation' });
    res.status(201).json({ conversation: publicConversation(conversation) });
  } catch (error) { next(error); }
});

r.delete('/conversations/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid conversation ID.', code: 'INVALID_CONVERSATION_ID' });
    }
    const deleted = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.userId }).select('_id').lean();
    if (!deleted) return res.status(404).json({ error: 'Conversation not found.', code: 'CONVERSATION_NOT_FOUND' });
    return res.json({ success: true, deletedId: String(deleted._id) });
  } catch (error) { next(error); }
});

r.get('/conversations/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation ID.' });
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId }).lean();
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
    res.json({ conversation: publicConversation(conversation) });
  } catch (error) { next(error); }
});

r.post('/conversations/:id/messages', async (req, res, next) => {
  try {
    const config = req.app.locals.config;
    if (!config.aiApiKey) return res.status(503).json({ error: 'AI is not configured. Add AI_API_KEY to backend/.env.', code: 'AI_NOT_CONFIGURED' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation ID.' });
    const parsed = messageInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Message must contain 1–12000 characters.' });

    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });

    const workspace = await Resource.find({ userId: req.userId })
      .select('type title description status priority dueDate')
      .sort({ updatedAt: -1 })
      .limit(40)
      .lean();

    const history = conversation.messages.map(({ role, content }) => ({ role, content }));
    const result = await generateAssistantResponse({
      config,
      messages: [...history, { role: 'user', content: parsed.data.content }],
      context: workspace
    });

    const proposalSchema = z.object({
      type: z.enum(resourceTypes),
      title: z.string().trim().min(1).max(180),
      description: z.string().max(5000).optional().default(''),
      priority: z.enum(priorities).optional().default('medium'),
      dueDate: z.string().datetime().nullable().optional()
    });
    const proposals = [];
    for (const candidate of result.proposals.slice(0, 8)) {
      const valid = proposalSchema.safeParse(candidate);
      if (valid.success) proposals.push({ ...valid.data, dueDate: valid.data.dueDate ? new Date(valid.data.dueDate) : null, status: 'pending' });
    }

    conversation.messages.push(
      { role: 'user', content: parsed.data.content },
      { role: 'assistant', content: result.message || 'I could not formulate a response.' }
    );
    if (conversation.messages.length > 40) conversation.messages = conversation.messages.slice(-40);
    const proposalStartIndex = conversation.proposals.length;
    conversation.proposals.push(...proposals);
    if (conversation.proposals.length > 40) conversation.proposals = conversation.proposals.slice(-40);
    if (conversation.title === 'New conversation') {
      conversation.title = parsed.data.content.slice(0, 70);
    }
    await conversation.save();

    res.json({
      conversation: publicConversation(conversation),
      assistant: { message: result.message, insights: result.insights || [] },
      proposals: proposals.length ? conversation.proposals.slice(proposalStartIndex, proposalStartIndex + proposals.length) : []
    });
  } catch (error) {
    if (typeof error.code === 'string' && error.code.startsWith('AI_')) {
      return res.status(error.status || 502).json({
        error: error.message || 'AI request failed.',
        code: error.code,
        ...(error.retryAfter ? { retryAfter: error.retryAfter } : {})
      });
    }
    next(error);
  }
});

r.post('/conversations/:id/proposals/:proposalId/approve', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.proposalId)) {
      return res.status(400).json({ error: 'Invalid conversation or proposal ID.' });
    }
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
    const proposal = conversation.proposals.id(req.params.proposalId);
    if (!proposal) return res.status(404).json({ error: 'Proposal not found.' });
    if (proposal.status !== 'pending') return res.status(409).json({ error: 'This proposal has already been decided.' });

    proposal.status = 'approved';
    proposal.decidedAt = new Date();
    await conversation.save();

    try {
      const resource = await Resource.create({
        userId: req.userId,
        type: proposal.type,
        title: proposal.title,
        description: proposal.description,
        priority: proposal.priority,
        dueDate: proposal.dueDate,
        status: 'planned',
        metadata: { source: 'lifeos-ai-proposal', conversationId: String(conversation._id), proposalId: String(proposal._id) }
      });
      proposal.status = 'executed';
      proposal.resourceId = resource._id;
      await conversation.save();
      return res.status(201).json({ success: true, resource, proposal });
    } catch (error) {
      proposal.status = 'pending';
      proposal.decidedAt = null;
      await conversation.save();
      throw error;
    }
  } catch (error) { next(error); }
});

r.post('/conversations/:id/proposals/:proposalId/reject', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.proposalId)) {
      return res.status(400).json({ error: 'Invalid conversation or proposal ID.' });
    }
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
    const proposal = conversation.proposals.id(req.params.proposalId);
    if (!proposal) return res.status(404).json({ error: 'Proposal not found.' });
    if (proposal.status !== 'pending') return res.status(409).json({ error: 'This proposal has already been decided.' });
    proposal.status = 'rejected';
    proposal.decidedAt = new Date();
    await conversation.save();
    res.json({ success: true, proposal });
  } catch (error) { next(error); }
});

export default r;
