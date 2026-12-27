import { AnalyticsEvent } from './models.js';

export async function recordEvent(data) {
  const doc = new AnalyticsEvent({
    ...data,
    timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
  });
  await doc.save();
  return doc.toObject();
}

export async function listEvents({
  page = 1,
  limit = 20,
  event,
  distinctId,
  sessionId,
  userId,
  from,
  to,
} = {}) {
  const query = {};
  if (event) query.event = event;
  if (distinctId) query.distinctId = distinctId;
  if (sessionId) query.sessionId = sessionId;
  if (userId) query.userId = userId;
  if (from || to) {
    query.timestamp = {};
    if (from) query.timestamp.$gte = new Date(from);
    if (to) query.timestamp.$lte = new Date(to);
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AnalyticsEvent.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AnalyticsEvent.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getEventSummary({ from, to } = {}) {
  const match = {};
  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = new Date(from);
    if (to) match.timestamp.$lte = new Date(to);
  }

  const [totalEvents, eventsByName, distinctUsers, sessions] = await Promise.all([
    AnalyticsEvent.countDocuments(match),
    AnalyticsEvent.aggregate([
      { $match: match },
      { $group: { _id: '$event', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AnalyticsEvent.distinct('distinctId', match),
    AnalyticsEvent.distinct('sessionId', match),
  ]);

  return {
    totalEvents,
    eventsByName: eventsByName.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {}),
    distinctUsers: distinctUsers.length,
    sessions: sessions.length,
    period: { from, to },
  };
}
