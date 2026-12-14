import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true, maxlength: 12000 },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const proposalSchema = new mongoose.Schema({
  type: { type: String, enum: ['task', 'goal', 'project', 'event', 'habit', 'note', 'memory', 'document', 'learning', 'career', 'wellness', 'finance'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: '', maxlength: 5000 },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  dueDate: { type: Date, default: null },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'executed'], default: 'pending' },
  resourceId: { type: mongoose.Schema.Types.ObjectId, default: null },
  createdAt: { type: Date, default: Date.now },
  decidedAt: { type: Date, default: null }
}, { _id: true });

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, default: 'New conversation', trim: true, maxlength: 160 },
  messages: { type: [messageSchema], default: [] },
  proposals: { type: [proposalSchema], default: [] }
}, { timestamps: true, versionKey: false });

schema.index({ userId: 1, updatedAt: -1 });

export default mongoose.models.Conversation || mongoose.model('Conversation', schema);
