import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { baseSchemaFields, statusField } from '../../shared/modelConventions.js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'operator', 'super_admin'],
      required: true,
      default: 'student',
    },
    fullName: { type: String, trim: true },
    nickname: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    bio: { type: String, trim: true, maxlength: 280 },
    location: {
      city: { type: String, trim: true, maxlength: 80 },
      state: { type: String, trim: true, maxlength: 80 },
      country: { type: String, trim: true, maxlength: 80, default: 'India' },
    },
    avatarSource: {
      type: String,
      enum: ['none', 'gallery', 'upload'],
      default: 'none',
    },
    avatarId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformAvatar',
      default: null,
    },
    avatarDataUrl: { type: String, default: null },
    isProfilePublic: { type: Boolean, default: false },
    socialLinks: {
      linkedin: { type: String, trim: true, maxlength: 300 },
      x: { type: String, trim: true, maxlength: 300 },
      youtube: { type: String, trim: true, maxlength: 300 },
      github: { type: String, trim: true, maxlength: 300 },
    },
    academicSnapshot: {
      institutionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Institution',
        default: null,
      },
      universityName: { type: String, trim: true, maxlength: 160 },
      collegeName: { type: String, trim: true, maxlength: 180 },
      programmeName: { type: String, trim: true, maxlength: 120 },
      branchName: { type: String, trim: true, maxlength: 120 },
      yearLabel: { type: String, trim: true, maxlength: 40 },
      semesterNumber: { type: Number, min: 1, max: 16 },
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    status: statusField('account'),
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    emailVerificationExpires: { type: Date },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    lastLoginAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ passwordResetToken: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
});

// Ensure methods object exists before adding methods
if (!userSchema.methods) {
  userSchema.methods = {};
}

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  delete obj.avatarDataUrl;
  return obj;
};

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    revokedAt: { type: Date },
    deviceInfo: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    lastUsedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

sessionSchema.index({ userId: 1 });
sessionSchema.index({ expiresAt: 1 });
sessionSchema.index({ userId: 1, revoked: 1 });

if (!sessionSchema.methods) {
  sessionSchema.methods = {};
}

sessionSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.tokenHash;
  return obj;
};

const assignmentSchema = new mongoose.Schema(
  {
    operatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    disciplineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    grantedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'revoked'],
      default: 'active',
    },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

assignmentSchema.index({ operatorId: 1, subjectId: 1 }, { unique: true });
assignmentSchema.index({ subjectId: 1 });
assignmentSchema.index({ operatorId: 1, status: 1 });

if (!assignmentSchema.methods) {
  assignmentSchema.methods = {};
}

assignmentSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

const invitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    fullName: { type: String, trim: true },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    token: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked', 'expired'],
      default: 'pending',
    },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

invitationSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
invitationSchema.index({ status: 1 });
invitationSchema.index({ expiresAt: 1 });

if (!invitationSchema.methods) {
  invitationSchema.methods = {};
}

invitationSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.token;
  return obj;
};

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, required: true, trim: true },
    targetId: { type: mongoose.Schema.Types.Mixed },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    previousValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
    details: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String, trim: true },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ departmentId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });
auditLogSchema.index({ createdAt: -1 });

if (!auditLogSchema.methods) {
  auditLogSchema.methods = {};
}

auditLogSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
    },
    disciplineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
      required: true,
    },
    academicBatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicBatch',
      required: true,
    },
    curriculumVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumVersion',
      required: true,
    },
    semesterNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      required: true,
      default: 'pending',
    },
    completedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

studentProfileSchema.index({ collegeId: 1, status: 1 });
studentProfileSchema.index({ programmeId: 1, status: 1 });
studentProfileSchema.index({ academicBatchId: 1, status: 1 });

if (!studentProfileSchema.methods) {
  studentProfileSchema.methods = {};
}

studentProfileSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

const platformAvatarSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    category: {
      type: String,
      enum: ['Minimal', 'Campus', 'Engineering', 'Abstract', 'Other'],
      default: 'Minimal',
    },
    imageDataUrl: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0, min: 0 },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

platformAvatarSchema.index({ isActive: 1, displayOrder: 1, createdAt: -1 });

const communityWaitlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      default: null,
    },
    universityName: { type: String, required: true, trim: true, maxlength: 160 },
    branch: { type: String, trim: true, maxlength: 120 },
    yearLabel: { type: String, trim: true, maxlength: 40 },
    note: { type: String, trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ['waitlisted', 'approved', 'archived'],
      default: 'waitlisted',
      required: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

communityWaitlistSchema.index({ userId: 1, universityName: 1 }, { unique: true });
communityWaitlistSchema.index({ universityName: 1, status: 1 });
communityWaitlistSchema.index({ createdAt: -1 });

export const User = mongoose.model('User', userSchema);
export const Session = mongoose.model('Session', sessionSchema);
export const AdminAssignment = mongoose.model('AdminAssignment', assignmentSchema);
export const OperatorInvitation = mongoose.model(
  'OperatorInvitation',
  invitationSchema
);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
export const PlatformAvatar = mongoose.model('PlatformAvatar', platformAvatarSchema);
export const CommunityWaitlist = mongoose.model('CommunityWaitlist', communityWaitlistSchema);
