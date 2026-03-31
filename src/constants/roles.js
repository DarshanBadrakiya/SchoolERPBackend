const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  TEACHER: "teacher",
  STUDENT: "student",
  PARENT: "parent",
  ACCOUNTANT: "accountant",
  LIBRARIAN: "librarian",
  TRANSPORT_MANAGER: "transport_manager",
};

// Each role gets a set of permissions
// Format: "module:action"
const PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ["*"], // wildcard = everything

  [ROLES.ADMIN]: [
    "user:create", "user:read", "user:update", "user:delete",
    "student:create", "student:read", "student:update", "student:delete",
    "teacher:create", "teacher:read", "teacher:update", "teacher:delete",
    "attendance:create", "attendance:read", "attendance:update",
    "fees:create", "fees:read", "fees:update", "fees:delete",
    "timetable:create", "timetable:read", "timetable:update",
    "exam:create", "exam:read", "exam:update",
    "library:create", "library:read", "library:update",
    "transport:create", "transport:read", "transport:update",
    "communication:create", "communication:read",
    "academic:create", "academic:read", "academic:update",
    "report:read",
  ],

  [ROLES.TEACHER]: [
    "student:read",
    "attendance:create", "attendance:read", "attendance:update",
    "exam:create", "exam:read", "exam:update",
    "timetable:read",
    "communication:create", "communication:read",
    "library:read",
  ],

  [ROLES.ACCOUNTANT]: [
    "fees:create", "fees:read", "fees:update",
    "student:read",
    "report:read",
  ],

  [ROLES.LIBRARIAN]: [
    "library:create", "library:read", "library:update", "library:delete",
    "student:read",
  ],

  [ROLES.TRANSPORT_MANAGER]: [
    "transport:create", "transport:read", "transport:update",
    "student:read",
  ],

  [ROLES.STUDENT]: [
    "attendance:read",
    "exam:read",
    "timetable:read",
    "fees:read",
    "library:read",
    "communication:read",
  ],

  [ROLES.PARENT]: [
    "attendance:read",
    "exam:read",
    "fees:read",
    "communication:read",
  ],
};

// Helper — check if a role has a permission
const hasPermission = (role, permission) => {
  const rolePermissions = PERMISSIONS[role];
  if (!rolePermissions) return false;
  if (rolePermissions.includes("*")) return true; // super admin
  return rolePermissions.includes(permission);
};

module.exports = { ROLES, PERMISSIONS, hasPermission };