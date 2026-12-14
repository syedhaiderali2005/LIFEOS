import mongoose from 'mongoose';

const growthEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: '', maxlength: 5000 },
  kind: { type: String, enum: ['skill', 'learning', 'opportunity'], required: true, index: true },
  status: { type: String, enum: ['planned', 'in_progress', 'completed', 'paused'], default: 'planned' },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  targetDate: { type: Date, default: null },
  sourceUrl: { type: String, default: '', maxlength: 1000 },
  tags: { type: [String], default: [] }
}, { timestamps: true, versionKey: false });

growthEntrySchema.index({ userId: 1, kind: 1, updatedAt: -1 });
export default mongoose.models.GrowthEntry || mongoose.model('GrowthEntry', growthEntrySchema);
