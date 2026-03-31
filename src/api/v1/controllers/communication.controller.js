const communicationService = require("../services/communication.service");
const ApiResponse = require("../../../utils/ApiResponse");
const asyncHandler = require("../../../utils/asyncHandler");

// ── Announcements ─────────────────────────────────────────
const createAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await communicationService.createAnnouncement(
    req.body,
    req.user._id
  );
  res.status(201).json(new ApiResponse(201, announcement, "Announcement created successfully."));
});

const getAllAnnouncements = asyncHandler(async (req, res) => {
  const result = await communicationService.getAllAnnouncements(req.query, req.user);
  res.status(200).json(new ApiResponse(200, result, "Announcements fetched successfully."));
});

const getAnnouncementById = asyncHandler(async (req, res) => {
  const announcement = await communicationService.getAnnouncementById(
    req.params.id,
    req.user._id
  );
  res.status(200).json(new ApiResponse(200, announcement, "Announcement fetched successfully."));
});

const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await communicationService.updateAnnouncement(
    req.params.id,
    req.body,
    req.user._id
  );
  res.status(200).json(new ApiResponse(200, announcement, "Announcement updated successfully."));
});

const deleteAnnouncement = asyncHandler(async (req, res) => {
  await communicationService.deleteAnnouncement(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, null, "Announcement deleted successfully."));
});

const togglePin = asyncHandler(async (req, res) => {
  const announcement = await communicationService.togglePin(req.params.id);
  res.status(200).json(new ApiResponse(200, announcement, "Announcement pin toggled."));
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const result = await communicationService.getUnreadCount(
    req.user._id,
    req.user.role
  );
  res.status(200).json(new ApiResponse(200, result, "Unread count fetched."));
});

// ── Messages ──────────────────────────────────────────────
const sendMessage = asyncHandler(async (req, res) => {
  const message = await communicationService.sendMessage(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, message, "Message sent successfully."));
});

const getInbox = asyncHandler(async (req, res) => {
  const result = await communicationService.getInbox(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, result, "Inbox fetched successfully."));
});

const getSentMessages = asyncHandler(async (req, res) => {
  const result = await communicationService.getSentMessages(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, result, "Sent messages fetched successfully."));
});

const getMessageById = asyncHandler(async (req, res) => {
  const message = await communicationService.getMessageById(
    req.params.id,
    req.user._id
  );
  res.status(200).json(new ApiResponse(200, message, "Message fetched successfully."));
});

const getThreadMessages = asyncHandler(async (req, res) => {
  const messages = await communicationService.getThreadMessages(
    req.params.threadId,
    req.user._id
  );
  res.status(200).json(new ApiResponse(200, messages, "Thread fetched successfully."));
});

const deleteMessage = asyncHandler(async (req, res) => {
  await communicationService.deleteMessage(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, null, "Message deleted successfully."));
});

const getUnreadMessageCount = asyncHandler(async (req, res) => {
  const result = await communicationService.getUnreadMessageCount(req.user._id);
  res.status(200).json(new ApiResponse(200, result, "Unread message count fetched."));
});

module.exports = {
  createAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,
  updateAnnouncement,
  deleteAnnouncement,
  togglePin,
  getUnreadCount,
  sendMessage,
  getInbox,
  getSentMessages,
  getMessageById,
  getThreadMessages,
  deleteMessage,
  getUnreadMessageCount,
};