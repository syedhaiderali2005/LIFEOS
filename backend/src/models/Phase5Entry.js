import mongoose from 'mongoose';

const phase5EntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  domain: { type: String, enum: ['finance', 'education', 'career', 'wellness', 'family', 'documents', 'knowledge', 'journal'], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: '', maxlength: 10000 },
  status: { type: String, enum: ['planned', 'in_progress', 'completed', 'paused', 'cancelled'], default: 'planned' },
  dueDate: { type: Date, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Binary content is used only for user-owned document records. Lists always exclude it.
  fileData: { type: Buffer, default: undefined, select: false },
  fileName: { type: String, default: null, maxlength: 255 },
  contentType: { type: String, default: null, maxlength: 120 },
  fileSize: { type: Number, default: null }
}, { timestamps: true, versionKey: false });

phase5EntrySchema.index({ userId: 1, domain: 1, createdAt: -1 });
phase5EntrySchema.index({ userId: 1, domain: 1, dueDate: 1 });

export default mongoose.models.Phase5Entry || mongoose.model('Phase5Entry', phase5EntrySchema);
