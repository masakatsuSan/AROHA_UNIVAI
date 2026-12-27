import mongoose from 'mongoose';

export const STATUS_ENUMS = {
  academic: ['draft', 'in_review', 'published', 'archived'],
  content: [
    'draft',
    'in_review',
    'changes_requested',
    'approved',
    'published',
    'archived',
  ],
  account: ['pending_verification', 'active', 'suspended', 'deletion_pending'],
  marking: ['unmarked', 'self_checked', 'verified'],
};

export function baseSchemaFields() {
  return {
    createdAt: { type: Date, default: Date.now, immutable: true },
    updatedAt: { type: Date, default: Date.now },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  };
}

export function statusField(enumKey) {
  const allowed = STATUS_ENUMS[enumKey];
  if (!allowed) {
    throw new Error(`Unknown status enum key: ${enumKey}`);
  }
  return {
    type: String,
    enum: allowed,
    required: true,
  };
}

export function updatedAtMiddleware(schema) {
  schema.pre('save', function (next) {
    if (this.isModified() && !this.isNew) {
      this.updatedAt = new Date();
    }
    next();
  });
}
