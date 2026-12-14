import mongoose from 'mongoose';

const relationTypes = [
  'supports',
  'depends_on',
  'belongs_to',
  'contributes_to',
  'blocks',
  'related_to'
];

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sourceResourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
  targetResourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
  relationType: { type: String, enum: relationTypes, required: true },
  note: { type: String, trim: true, default: '', maxlength: 300 }
}, { timestamps: true, versionKey: false });

schema.index(
  { userId: 1, sourceResourceId: 1, targetResourceId: 1, relationType: 1 },
  { unique: true, name: 'unique_user_resource_relation' }
);
schema.index({ userId: 1, sourceResourceId: 1 });
schema.index({ userId: 1, targetResourceId: 1 });

export { relationTypes };
export default mongoose.models.ResourceRelation || mongoose.model('ResourceRelation', schema);
