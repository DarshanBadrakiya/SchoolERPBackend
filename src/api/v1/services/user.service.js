// src/api/v1/services/user.service.js
const User = require("../../../models/User.model");
const ApiError = require("../../../utils/ApiError");
const { paginate, paginationResponse } = require("../../../helpers/pagination.helper");
const logger = require("../../../config/logger.config");

const getAllUsers = async (query) => {
  const { page = 1, limit = 10, search, role, status } = query;
  const { skip } = paginate(query, page, limit);

  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName:  { $regex: search, $options: "i" } },
      { email:     { $regex: search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password -refreshToken -passwordResetToken -passwordResetExpiry")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  return { users, pagination: paginationResponse(total, page, limit) };
};

const getUserById = async (id) => {
  const user = await User.findById(id)
    .select("-password -refreshToken -passwordResetToken -passwordResetExpiry");
  if (!user) throw new ApiError(404, "User not found.");
  return user;
};

const createUser = async (data, createdBy) => {
  const existing = await User.findOne({ email: data.email });
  if (existing) throw new ApiError(409, "A user with this email already exists.");

  const user = await User.create({ ...data, createdBy });

  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.refreshToken;

  logger.info(`✅ User created: ${user.email} [${user.role}] by ${createdBy}`);
  return safeUser;
};

const updateUser = async (id, data, requesterId) => {
  // Prevent changing own role or status
  if (id.toString() === requesterId.toString()) {
    if (data.role || data.status) {
      throw new ApiError(403, "You cannot change your own role or status.");
    }
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true, runValidators: true }
  ).select("-password -refreshToken");

  if (!user) throw new ApiError(404, "User not found.");
  logger.info(`✅ User updated: ${user.email}`);
  return user;
};

const suspendUser = async (id, requesterId) => {
  if (id.toString() === requesterId.toString()) {
    throw new ApiError(403, "You cannot suspend your own account.");
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found.");
  if (user.role === "super_admin") throw new ApiError(403, "Cannot suspend a super admin.");

  user.status = user.status === "suspended" ? "active" : "suspended";
  await user.save();

  logger.info(`🔒 User ${user.status}: ${user.email}`);
  return user;
};

const deleteUser = async (id, requesterId) => {
  if (id.toString() === requesterId.toString()) {
    throw new ApiError(403, "You cannot delete your own account.");
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found.");
  if (user.role === "super_admin") throw new ApiError(403, "Cannot delete a super admin.");

  await User.findByIdAndDelete(id);
  logger.info(`🗑️ User deleted: ${user.email}`);
};

const resetUserPassword = async (id, newPassword, requesterId) => {
  const user = await User.findById(id).select("+password");
  if (!user) throw new ApiError(404, "User not found.");

  user.password = newPassword;
  await user.save();

  logger.info(`🔑 Password reset by admin for: ${user.email} (by ${requesterId})`);
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  suspendUser,
  deleteUser,
  resetUserPassword,
};