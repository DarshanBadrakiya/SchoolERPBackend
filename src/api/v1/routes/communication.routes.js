const express = require("express");
const router = express.Router();

const communicationController = require("../controllers/communication.controller");
const { protect } = require("../../../middlewares/auth.middleware");
const { authorizeRoles, authorizePermission } = require("../../../middlewares/rbac.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  sendMessageSchema,
} = require("../validations/communication.validation");

const ADMIN_ROLES = ["super_admin", "admin"];
const STAFF_ROLES = ["super_admin", "admin", "teacher"];
const ALL_ROLES = ["super_admin", "admin", "teacher", "student", "parent",
  "accountant", "librarian", "transport_manager"];

// ════════════════════════════════════════════════════════════
// ANNOUNCEMENT ROUTES
// ════════════════════════════════════════════════════════════

// Unread count (before /:id)
router.get("/announcements/unread-count",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getUnreadCount
);

router.post("/announcements",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("communication:create"),
  validate(createAnnouncementSchema),
  communicationController.createAnnouncement
);

router.get("/announcements",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getAllAnnouncements
);

router.get("/announcements/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getAnnouncementById
);

router.put("/announcements/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("communication:create"),
  validate(updateAnnouncementSchema),
  communicationController.updateAnnouncement
);

router.patch("/announcements/:id/pin",
  protect,
  authorizeRoles(...ADMIN_ROLES),
  authorizePermission("communication:create"),
  communicationController.togglePin
);

router.delete("/announcements/:id",
  protect,
  authorizeRoles(...STAFF_ROLES),
  authorizePermission("communication:create"),
  communicationController.deleteAnnouncement
);

// ════════════════════════════════════════════════════════════
// MESSAGE ROUTES
// ════════════════════════════════════════════════════════════

// Unread count (before /:id)
router.get("/messages/unread-count",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getUnreadMessageCount
);

router.get("/messages/inbox",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getInbox
);

router.get("/messages/sent",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getSentMessages
);

router.get("/messages/thread/:threadId",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getThreadMessages
);

router.post("/messages",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:create"),
  validate(sendMessageSchema),
  communicationController.sendMessage
);

router.get("/messages/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.getMessageById
);

router.delete("/messages/:id",
  protect,
  authorizeRoles(...ALL_ROLES),
  authorizePermission("communication:read"),
  communicationController.deleteMessage
);

module.exports = router;