const Announcement = require("../../../models/Announcement.model");
const Message = require("../../../models/Message.model");
const User = require("../../../models/User.model");
const ApiError = require("../../../utils/ApiError");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

// ════════════════════════════════════════════════════════════
// ANNOUNCEMENT SERVICES
// ════════════════════════════════════════════════════════════

const createAnnouncement = async (data, createdBy) => {
  const announcement = await Announcement.create({ ...data, createdBy });

  await announcement.populate("createdBy", "firstName lastName role");

  logger.info(`✅ Announcement created: "${announcement.title}" by ${createdBy}`);
  return announcement;
};

const getAllAnnouncements = async (query, user) => {
  const {
    page = 1, limit = 10,
    type, priority, class: targetClass,
    isPublished, isPinned, search,
  } = query;

  const { skip } = paginate(query, page, limit);

  const now = new Date();

  // Base filter — admins see everything, others see published & not expired
  const filter = {};

  if (["super_admin", "admin"].includes(user.role)) {
    // Admins can see all announcements regardless of publish time
    // No publishAt or isPublished restriction
  } else {
    // Non-admins: only published, not expired, and targeted at their role
    filter.isPublished = true;
    filter.$and = [
      // Not expired
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      // Targeted at their role
      {
        $or: [
          { "targetAudience.roles": "all" },
          { "targetAudience.roles": user.role },
        ],
      },
    ];
  }

  // Optional filters
  if (type) filter.type = type;
  if (priority) filter.priority = priority;
  if (isPinned !== undefined) filter.isPinned = isPinned === "true";
  if (targetClass) filter["targetAudience.classes"] = { $in: [targetClass, ""] };
  if (search) {
    const searchFilter = { $or: [
      { title: { $regex: search, $options: "i" } },
      { content: { $regex: search, $options: "i" } },
    ]};
    // Merge search with existing $and to avoid overwriting
    if (filter.$and) {
      filter.$and.push(searchFilter);
    } else {
      filter.$and = [searchFilter];
    }
  }

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate("createdBy", "firstName lastName role")
      .select("-readBy")
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Announcement.countDocuments(filter),
  ]);

  return {
    announcements,
    pagination: paginationResponse(total, page, limit),
  };
};

const getAnnouncementById = async (id, userId) => {
  const announcement = await Announcement.findById(id)
    .populate("createdBy", "firstName lastName role")
    .populate("readBy.user", "firstName lastName");

  if (!announcement) throw new ApiError(404, "Announcement not found.");

  // Mark as read if not already
  const alreadyRead = announcement.readBy.some(
    (r) => r.user?._id?.toString() === userId.toString()
  );

  if (!alreadyRead) {
    announcement.readBy.push({ user: userId, readAt: new Date() });
    await announcement.save();
  }

  return announcement;
};

const updateAnnouncement = async (id, data, userId) => {
  const announcement = await Announcement.findById(id);
  if (!announcement) throw new ApiError(404, "Announcement not found.");

  // Only creator or admin can update
  if (
    announcement.createdBy.toString() !== userId.toString() &&
    !["super_admin", "admin"].includes((await User.findById(userId))?.role)
  ) {
    throw new ApiError(403, "You can only update your own announcements.");
  }

  const updated = await Announcement.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).populate("createdBy", "firstName lastName");

  logger.info(`✅ Announcement updated: ${id}`);
  return updated;
};

const deleteAnnouncement = async (id, userId) => {
  const announcement = await Announcement.findById(id);
  if (!announcement) throw new ApiError(404, "Announcement not found.");

  const user = await User.findById(userId);

  if (
    announcement.createdBy.toString() !== userId.toString() &&
    !["super_admin", "admin"].includes(user?.role)
  ) {
    throw new ApiError(403, "You can only delete your own announcements.");
  }

  await Announcement.findByIdAndDelete(id);
  logger.info(`🗑️ Announcement deleted: ${id}`);
};

const togglePin = async (id) => {
  const announcement = await Announcement.findById(id);
  if (!announcement) throw new ApiError(404, "Announcement not found.");

  announcement.isPinned = !announcement.isPinned;
  await announcement.save();

  logger.info(`📌 Announcement ${announcement.isPinned ? "pinned" : "unpinned"}: ${id}`);
  return announcement;
};

const getUnreadCount = async (userId, userRole) => {
  const now = new Date();

  const filter = {
    isPublished: true,
    publishAt: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    "readBy.user": { $ne: userId },
  };

  // Role-based targeting
  if (!["super_admin", "admin"].includes(userRole)) {
    filter.$and = [
      {
        $or: [
          { "targetAudience.roles": "all" },
          { "targetAudience.roles": userRole },
        ],
      },
    ];
  }

  const count = await Announcement.countDocuments(filter);
  return { unreadCount: count };
};

// ════════════════════════════════════════════════════════════
// MESSAGE SERVICES
// ════════════════════════════════════════════════════════════

const sendMessage = async (data, senderId) => {
  const { recipients, subject, body, type, parentMessage } = data;

  // Validate all recipients exist
  const users = await User.find({ _id: { $in: recipients } }).select("_id");
  if (users.length !== recipients.length) {
    throw new ApiError(400, "One or more recipient IDs are invalid.");
  }

  // Cannot send to yourself
  if (recipients.includes(senderId.toString())) {
    throw new ApiError(400, "You cannot send a message to yourself.");
  }

  // Build recipient list
  const recipientList = recipients.map((userId) => ({
    user: userId,
    isRead: false,
    readAt: null,
    isDeleted: false,
  }));

  // Handle reply — set threadId
  let threadId = null;
  if (parentMessage) {
    const parent = await Message.findById(parentMessage);
    if (!parent) throw new ApiError(404, "Parent message not found.");
    threadId = parent.threadId || parent._id;
  }

  const message = await Message.create({
    sender: senderId,
    recipients: recipientList,
    subject,
    body,
    type,
    parentMessage: parentMessage || null,
    threadId,
  });

  await message.populate([
    { path: "sender", select: "firstName lastName role" },
    { path: "recipients.user", select: "firstName lastName role" },
  ]);

  logger.info(
    `✅ Message sent: "${subject}" from ${senderId} to ${recipients.length} recipient(s)`
  );
  return message;
};

const getInbox = async (userId, query) => {
  const { page = 1, limit = 20, isRead, search } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {
    "recipients.user": userId,
    "recipients.isDeleted": false,
  };

  if (isRead !== undefined) {
    filter["recipients.isRead"] = isRead === "true";
  }

  if (search) {
    filter.$or = [
      { subject: { $regex: search, $options: "i" } },
      { body: { $regex: search, $options: "i" } },
    ];
  }

  const [messages, total] = await Promise.all([
    Message.find(filter)
      .populate("sender", "firstName lastName role")
      .select("-recipients.isDeleted")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Message.countDocuments(filter),
  ]);

  return {
    messages,
    pagination: paginationResponse(total, page, limit),
  };
};

const getSentMessages = async (userId, query) => {
  const { page = 1, limit = 20, search } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {
    sender: userId,
    isDeletedBySender: false,
  };

  if (search) {
    filter.$or = [
      { subject: { $regex: search, $options: "i" } },
      { body: { $regex: search, $options: "i" } },
    ];
  }

  const [messages, total] = await Promise.all([
    Message.find(filter)
      .populate("recipients.user", "firstName lastName role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Message.countDocuments(filter),
  ]);

  return {
    messages,
    pagination: paginationResponse(total, page, limit),
  };
};

const getMessageById = async (messageId, userId) => {
  const message = await Message.findById(messageId)
    .populate("sender", "firstName lastName role")
    .populate("recipients.user", "firstName lastName role")
    .populate("parentMessage", "subject sender");

  if (!message) throw new ApiError(404, "Message not found.");

  // Check user is sender or recipient
  const isSender = message.sender._id.toString() === userId.toString();
  const recipientEntry = message.recipients.find(
    (r) => r.user._id.toString() === userId.toString()
  );

  if (!isSender && !recipientEntry) {
    throw new ApiError(403, "You don't have access to this message.");
  }

  // Mark as read if recipient
  if (recipientEntry && !recipientEntry.isRead) {
    await Message.updateOne(
      { _id: messageId, "recipients.user": userId },
      {
        $set: {
          "recipients.$.isRead": true,
          "recipients.$.readAt": new Date(),
        },
      }
    );
  }

  return message;
};

const getThreadMessages = async (threadId, userId) => {
  const messages = await Message.find({
    $or: [{ _id: threadId }, { threadId }],
  })
    .populate("sender", "firstName lastName role")
    .sort({ createdAt: 1 });

  if (messages.length === 0) throw new ApiError(404, "Thread not found.");

  return messages;
};

const deleteMessage = async (messageId, userId) => {
  const message = await Message.findById(messageId);
  if (!message) throw new ApiError(404, "Message not found.");

  const isSender = message.sender.toString() === userId.toString();
  const recipientEntry = message.recipients.find(
    (r) => r.user.toString() === userId.toString()
  );

  if (!isSender && !recipientEntry) {
    throw new ApiError(403, "You don't have access to this message.");
  }

  if (isSender) {
    // Soft delete for sender
    await Message.findByIdAndUpdate(messageId, { isDeletedBySender: true });
  } else {
    // Soft delete for recipient
    await Message.updateOne(
      { _id: messageId, "recipients.user": userId },
      { $set: { "recipients.$.isDeleted": true } }
    );
  }

  logger.info(`🗑️ Message deleted by user ${userId}: ${messageId}`);
};

const getUnreadMessageCount = async (userId) => {
  const count = await Message.countDocuments({
    "recipients.user": userId,
    "recipients.isRead": false,
    "recipients.isDeleted": false,
  });
  return { unreadCount: count };
};

module.exports = {
  // Announcements
  createAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,
  updateAnnouncement,
  deleteAnnouncement,
  togglePin,
  getUnreadCount,
  // Messages
  sendMessage,
  getInbox,
  getSentMessages,
  getMessageById,
  getThreadMessages,
  deleteMessage,
  getUnreadMessageCount,
};