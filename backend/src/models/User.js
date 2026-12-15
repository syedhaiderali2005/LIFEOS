import mongoose from 'mongoose';

const refreshSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  lastUsedAt: { type: Date, default: Date.now },
  userAgent: { type: String, maxlength: 300 },
  ip: { type: String, maxlength: 100 }
}, { _id: true });

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  timezone: { type: String, default: 'Asia/Karachi' },
  language: { type: String, enum: ['en', 'ur', 'ur-Latn'], default: 'en' },
  refreshSessions: { type: [refreshSessionSchema], default: [], select: false },
  loginOtpHash: { type: String, default: undefined, select: false },
  loginOtpExpiresAt: { type: Date, default: undefined, select: false },
  loginOtpAttempts: { type: Number, default: 0, select: false },
  loginOtpSentAt: { type: Date, default: undefined, select: false }
}, { timestamps: true, versionKey: false });

export default mongoose.models.User || mongoose.model('User', schema);
