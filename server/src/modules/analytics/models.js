import mongoose from 'mongoose';
import { baseSchemaFields } from '../../shared/modelConventions.js';

const ANALYTIC_EVENTS = new Set([
  'user_registered',
  'email_verified',
  'onboarding_completed',
  'subject_opened',
  'unit_opened',
  'chapter_opened',
  'topic_opened',
  'theory_section_viewed',
  'theory_section_completed',
  'topic_progress_updated',
  'pyq_list_opened',
  'pyq_opened',
  'pyq_attempt_started',
  'pyq_attempt_submitted',
  'solution_opened',
  'topic_bookmarked',
  'search_performed',
  'search_no_results',
  'content_feedback_submitted',
  'content_request_submitted',
  'session_started',
  'session_ended',
  'topic_engagement_recorded',
  'route_changed',
]);

const analyticsEventSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      required: true,
      trim: true,
      enum: [...ANALYTIC_EVENTS],
    },
    distinctId: {
      type: String,
      required: true,
      trim: true,
    },
    sessionId: {
      type: String,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    properties: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

analyticsEventSchema.index({ distinctId: 1, timestamp: -1 });
analyticsEventSchema.index({ event: 1, timestamp: -1 });
analyticsEventSchema.index({ sessionId: 1 });
analyticsEventSchema.index({ userId: 1, timestamp: -1 });

export const AnalyticsEvent = mongoose.model('AnalyticsEvent', analyticsEventSchema);
