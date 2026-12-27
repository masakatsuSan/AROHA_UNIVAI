import mongoose from 'mongoose';
import { baseSchemaFields } from '../../shared/modelConventions.js';

const student360AccessSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: { type: String, required: true, trim: true },
    ipAddress: { type: String, trim: true },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

student360AccessSchema.index({ actorId: 1 });
student360AccessSchema.index({ targetStudentId: 1 });
student360AccessSchema.index({ createdAt: -1 });

student360AccessSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

export const Student360Access = mongoose.model(
  'Student360Access',
  student360AccessSchema
);
