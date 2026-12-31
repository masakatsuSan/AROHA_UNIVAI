import mongoose from 'mongoose';
import { baseSchemaFields, statusField } from '../../shared/modelConventions.js';

const commonFields = baseSchemaFields();

const academicYearSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
    },
    label: { type: String, required: true, trim: true },
    yearNumber: { type: Number, required: true, min: 1, max: 10 },
    semesterNumbers: { type: [Number], default: [] },
    displayOrder: { type: Number, default: 0, min: 0 },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

academicYearSchema.index({ institutionId: 1, yearNumber: 1 }, { unique: true });
academicYearSchema.index({ programmeId: 1, displayOrder: 1 });

const semesterSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
    },
    semesterNumber: { type: Number, required: true, min: 1, max: 16 },
    label: { type: String, required: true, trim: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

semesterSchema.index({ institutionId: 1, semesterNumber: 1 }, { unique: true });
semesterSchema.index({ academicYearId: 1, semesterNumber: 1 });

export const AcademicYear = mongoose.models?.AcademicYear || mongoose.model('AcademicYear', academicYearSchema);
export const Semester = mongoose.models?.Semester || mongoose.model('Semester', semesterSchema);
