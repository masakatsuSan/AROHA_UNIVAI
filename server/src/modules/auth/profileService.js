import { User, StudentProfile, PlatformAvatar, CommunityWaitlist } from './models.js';
import { auditLog } from './service.js';
import { nicknameSchema, RESERVED_NICKNAMES } from './validators.js';
import { AppError } from '../../shared/errors/AppError.js';

async function resolveAvatarUrl(user) {
  if (!user) return null;
  if (user.avatarSource === 'upload' && user.avatarDataUrl) {
    return user.avatarDataUrl;
  }
  if (user.avatarSource === 'gallery' && user.avatarId) {
    const avatar = await PlatformAvatar.findById(user.avatarId).select('imageDataUrl isActive').lean();
    if (avatar && avatar.isActive) return avatar.imageDataUrl;
  }
  return null;
}

function sanitizePrivateUser(user, avatarUrl) {
  return {
    _id: user._id,
    email: user.email,
    role: user.role,
    fullName: user.fullName || '',
    nickname: user.nickname || '',
    bio: user.bio || '',
    location: {
      city: user.location?.city || '',
      state: user.location?.state || '',
      country: user.location?.country || 'India',
    },
    avatarSource: user.avatarSource || 'none',
    avatarId: user.avatarId || null,
    avatarUrl: avatarUrl || null,
    isProfilePublic: Boolean(user.isProfilePublic),
    socialLinks: {
      linkedin: user.socialLinks?.linkedin || '',
      x: user.socialLinks?.x || '',
      youtube: user.socialLinks?.youtube || '',
      github: user.socialLinks?.github || '',
    },
    academicSnapshot: {
      institutionId: user.academicSnapshot?.institutionId || null,
      universityName: user.academicSnapshot?.universityName || '',
      collegeName: user.academicSnapshot?.collegeName || '',
      programmeName: user.academicSnapshot?.programmeName || '',
      branchName: user.academicSnapshot?.branchName || '',
      yearLabel: user.academicSnapshot?.yearLabel || '',
      semesterNumber: user.academicSnapshot?.semesterNumber || null,
    },
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
  };
}

export async function getMyAccountProfile(userId) {
  const user = await User.findById(userId)
    .select(
      'email role fullName nickname bio location avatarSource avatarId avatarDataUrl isProfilePublic socialLinks academicSnapshot emailVerified createdAt'
    )
    .lean();
  if (!user) throw new AppError('User not found', 404);

  const [avatarUrl, studentProfile] = await Promise.all([
    resolveAvatarUrl(user),
    StudentProfile.findOne({ userId }).lean(),
  ]);

  return {
    user: sanitizePrivateUser(user, avatarUrl),
    studentProfile: studentProfile || null,
  };
}

export async function checkNicknameAvailability(rawNickname, excludeUserId) {
  const cleaned = String(rawNickname || '').trim().toLowerCase();
  if (!cleaned) {
    return { available: false, nickname: '', reason: 'Enter a nickname to check availability' };
  }
  if (RESERVED_NICKNAMES.has(cleaned)) {
    return { available: false, nickname: cleaned, reason: 'This handle is reserved by AROHA' };
  }
  const parsed = nicknameSchema.safeParse(cleaned);
  if (!parsed.success) {
    return {
      available: false,
      nickname: cleaned,
      reason: parsed.error.issues[0]?.message || 'Invalid nickname format',
    };
  }
  const existing = await User.findOne({
    nickname: cleaned,
    ...(excludeUserId ? { _id: { $ne: excludeUserId } } : {}),
  })
    .select('_id')
    .lean();

  return {
    available: !existing,
    nickname: cleaned,
    reason: existing ? 'That handle is already taken' : 'Available',
  };
}

export async function updateMyAccountProfile(userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  if (data.nickname !== undefined) {
    if (data.nickname === null || data.nickname === '') {
      user.nickname = undefined;
    } else {
      const check = await checkNicknameAvailability(data.nickname, userId);
      if (!check.available) {
        throw new AppError(check.reason || 'Nickname unavailable', 409);
      }
      user.nickname = check.nickname;
    }
  }

  if (data.fullName !== undefined) user.fullName = data.fullName;
  if (data.bio !== undefined) user.bio = data.bio || '';
  if (data.isProfilePublic !== undefined) user.isProfilePublic = Boolean(data.isProfilePublic);

  if (data.location) {
    user.location = {
      city: data.location.city ?? user.location?.city ?? '',
      state: data.location.state ?? user.location?.state ?? '',
      country: data.location.country || user.location?.country || 'India',
    };
  }

  if (data.socialLinks) {
    user.socialLinks = {
      linkedin: data.socialLinks.linkedin === undefined ? user.socialLinks?.linkedin || '' : data.socialLinks.linkedin || '',
      x: data.socialLinks.x === undefined ? user.socialLinks?.x || '' : data.socialLinks.x || '',
      youtube: data.socialLinks.youtube === undefined ? user.socialLinks?.youtube || '' : data.socialLinks.youtube || '',
      github: data.socialLinks.github === undefined ? user.socialLinks?.github || '' : data.socialLinks.github || '',
    };
  }

  if (data.academicSnapshot) {
    user.academicSnapshot = {
      institutionId:
        data.academicSnapshot.institutionId === undefined
          ? user.academicSnapshot?.institutionId || null
          : data.academicSnapshot.institutionId,
      universityName:
        data.academicSnapshot.universityName === undefined
          ? user.academicSnapshot?.universityName || ''
          : data.academicSnapshot.universityName || '',
      collegeName:
        data.academicSnapshot.collegeName === undefined
          ? user.academicSnapshot?.collegeName || ''
          : data.academicSnapshot.collegeName || '',
      programmeName:
        data.academicSnapshot.programmeName === undefined
          ? user.academicSnapshot?.programmeName || ''
          : data.academicSnapshot.programmeName || '',
      branchName:
        data.academicSnapshot.branchName === undefined
          ? user.academicSnapshot?.branchName || ''
          : data.academicSnapshot.branchName || '',
      yearLabel:
        data.academicSnapshot.yearLabel === undefined
          ? user.academicSnapshot?.yearLabel || ''
          : data.academicSnapshot.yearLabel || '',
      semesterNumber:
        data.academicSnapshot.semesterNumber === undefined
          ? user.academicSnapshot?.semesterNumber || null
          : data.academicSnapshot.semesterNumber,
    };
  }

  if (data.avatarSource === 'none') {
    user.avatarSource = 'none';
    user.avatarId = null;
    user.avatarDataUrl = null;
  } else if (data.avatarSource === 'gallery') {
    if (!data.avatarId) {
      throw new AppError('Select an avatar from the gallery', 400);
    }
    const avatar = await PlatformAvatar.findById(data.avatarId).select('_id isActive').lean();
    if (!avatar || !avatar.isActive) {
      throw new AppError('Selected avatar is not available', 400);
    }
    user.avatarSource = 'gallery';
    user.avatarId = avatar._id;
    user.avatarDataUrl = null;
  } else if (data.avatarSource === 'upload') {
    if (!data.avatarDataUrl) {
      throw new AppError('Upload an image file to set a custom photo', 400);
    }
    user.avatarSource = 'upload';
    user.avatarId = null;
    user.avatarDataUrl = data.avatarDataUrl;
  }

  user.updatedBy = userId;
  user.updatedAt = new Date();
  await user.save();

  const avatarUrl = await resolveAvatarUrl(user);
  return { user: sanitizePrivateUser(user, avatarUrl) };
}

export async function getPublicProfileByNickname(rawNickname) {
  const cleaned = String(rawNickname || '').trim().toLowerCase().replace(/^@/, '');
  if (!cleaned || !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(cleaned)) {
    throw new AppError('Profile not found', 404);
  }

  const user = await User.findOne({ nickname: cleaned, status: { $ne: 'suspended' } })
    .select(
      'fullName nickname bio location avatarSource avatarId avatarDataUrl isProfilePublic socialLinks academicSnapshot'
    )
    .lean();

  if (!user) {
    throw new AppError('Profile not found', 404);
  }

  if (!user.isProfilePublic) {
    return {
      isPrivate: true,
      nickname: user.nickname,
    };
  }

  const avatarUrl = await resolveAvatarUrl(user);

  // Explicit allowlist — NEVER return email, passwordHash, tokens, role, or internal IDs.
  return {
    isPrivate: false,
    profile: {
      fullName: user.fullName || user.nickname,
      nickname: user.nickname,
      bio: user.bio || '',
      location: [user.location?.city, user.location?.state, user.location?.country]
        .filter(Boolean)
        .join(', '),
      avatarUrl: avatarUrl || null,
      academics: {
        universityName: user.academicSnapshot?.universityName || '',
        collegeName: user.academicSnapshot?.collegeName || '',
        programmeName: user.academicSnapshot?.programmeName || '',
        branchName: user.academicSnapshot?.branchName || '',
        yearLabel: user.academicSnapshot?.yearLabel || '',
        semesterNumber: user.academicSnapshot?.semesterNumber || null,
      },
      socialLinks: {
        linkedin: user.socialLinks?.linkedin || '',
        x: user.socialLinks?.x || '',
        youtube: user.socialLinks?.youtube || '',
        github: user.socialLinks?.github || '',
      },
    },
  };
}

/* ========== Platform Avatar Gallery (Super Admin Curated) ========== */

export async function listPlatformAvatars({ includeInactive = false } = {}) {
  const query = includeInactive ? {} : { isActive: true };
  const items = await PlatformAvatar.find(query)
    .sort({ displayOrder: 1, createdAt: -1 })
    .select('label category imageDataUrl isActive displayOrder createdAt')
    .lean();
  return { items, total: items.length };
}

export async function createPlatformAvatar(data, actorId, ipAddress) {
  const doc = await PlatformAvatar.create({
    label: data.label,
    category: data.category || 'Minimal',
    imageDataUrl: data.imageDataUrl,
    isActive: data.isActive !== false,
    displayOrder: data.displayOrder || 0,
    uploadedBy: actorId,
    createdBy: actorId,
    updatedBy: actorId,
  });

  try {
    await auditLog({
      actorId,
      action: 'create_avatar',
      targetType: 'PlatformAvatar',
      targetId: doc._id,
      newValue: { label: doc.label, category: doc.category, isActive: doc.isActive },
      ipAddress,
    });
  } catch {
    // Non-fatal
  }

  return doc.toObject();
}

export async function updatePlatformAvatar(id, data, actorId, ipAddress) {
  const doc = await PlatformAvatar.findById(id);
  if (!doc) throw new AppError('Avatar not found', 404);

  if (data.label !== undefined) doc.label = data.label;
  if (data.category !== undefined) doc.category = data.category;
  if (data.isActive !== undefined) doc.isActive = Boolean(data.isActive);
  if (data.displayOrder !== undefined) doc.displayOrder = data.displayOrder;
  doc.updatedBy = actorId;
  doc.updatedAt = new Date();
  await doc.save();

  try {
    await auditLog({
      actorId,
      action: 'update_avatar',
      targetType: 'PlatformAvatar',
      targetId: doc._id,
      newValue: { label: doc.label, category: doc.category, isActive: doc.isActive },
      ipAddress,
    });
  } catch {
    // Non-fatal
  }

  return doc.toObject();
}

export async function deletePlatformAvatar(id, actorId, ipAddress) {
  const doc = await PlatformAvatar.findByIdAndDelete(id);
  if (!doc) throw new AppError('Avatar not found', 404);

  // Clear references cleanly so users fall back to initials
  await User.updateMany(
    { avatarSource: 'gallery', avatarId: id },
    { $set: { avatarSource: 'none', avatarId: null } }
  );

  try {
    await auditLog({
      actorId,
      action: 'delete_avatar',
      targetType: 'PlatformAvatar',
      targetId: doc._id,
      previousValue: { label: doc.label, category: doc.category },
      ipAddress,
    });
  } catch {
    // Non-fatal
  }

  return { _id: id };
}

/* ========== Community Server Waitlist (Indian Universities) ========== */

export async function getMyWaitlistEntries(userId) {
  const items = await CommunityWaitlist.find({ userId })
    .sort({ createdAt: -1 })
    .lean();
  return { items, total: items.length };
}

export async function joinCommunityWaitlist(userId, data) {
  const existing = await CommunityWaitlist.findOne({
    userId,
    universityName: data.universityName,
  });
  if (existing) {
    if (data.branch !== undefined) existing.branch = data.branch || '';
    if (data.yearLabel !== undefined) existing.yearLabel = data.yearLabel || '';
    if (data.note !== undefined) existing.note = data.note || '';
    existing.updatedBy = userId;
    existing.updatedAt = new Date();
    await existing.save();
    return existing.toObject();
  }

  const entry = await CommunityWaitlist.create({
    userId,
    institutionId: data.institutionId || null,
    universityName: data.universityName,
    branch: data.branch || '',
    yearLabel: data.yearLabel || '',
    note: data.note || '',
    status: 'waitlisted',
    createdBy: userId,
    updatedBy: userId,
  });
  return entry.toObject();
}

export async function listWaitlistEntries({ status, search } = {}) {
  const query = {};
  if (status) query.status = status;
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.universityName = { $regex: escaped, $options: 'i' };
  }

  const entries = await CommunityWaitlist.find(query)
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const userIds = [...new Set(entries.map((e) => String(e.userId)))];
  const users = userIds.length
    ? await User.find({ _id: { $in: userIds } })
        .select('email fullName nickname')
        .lean()
    : [];
  const userById = new Map(users.map((u) => [String(u._id), u]));

  const byUniversity = new Map();
  for (const e of entries) {
    const key = e.universityName;
    const prev = byUniversity.get(key) || { universityName: key, count: 0, approved: 0 };
    prev.count += 1;
    if (e.status === 'approved') prev.approved += 1;
    byUniversity.set(key, prev);
  }

  return {
    items: entries.map((e) => {
      const u = userById.get(String(e.userId));
      return {
        ...e,
        user: u ? { fullName: u.fullName || '', nickname: u.nickname || '', email: u.email } : null,
      };
    }),
    byUniversity: Array.from(byUniversity.values()).sort((a, b) => b.count - a.count),
    total: entries.length,
  };
}

export async function updateWaitlistStatus(entryId, status, actorId, ipAddress) {
  const entry = await CommunityWaitlist.findById(entryId);
  if (!entry) throw new AppError('Waitlist entry not found', 404);

  const prevStatus = entry.status;
  entry.status = status;
  entry.reviewedBy = actorId;
  entry.reviewedAt = new Date();
  entry.updatedBy = actorId;
  entry.updatedAt = new Date();
  await entry.save();

  try {
    await auditLog({
      actorId,
      action: 'update_community_waitlist',
      targetType: 'CommunityWaitlist',
      targetId: entry._id,
      previousValue: { status: prevStatus },
      newValue: { status, universityName: entry.universityName },
      ipAddress,
    });
  } catch {
    // Non-fatal
  }

  return entry.toObject();
}
