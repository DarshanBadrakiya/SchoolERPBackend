// src/api/v1/controllers/user.controller.js
const asyncHandler = require("../../../utils/asyncHandler");
const ApiResponse  = require("../../../utils/ApiResponse");
const userService  = require("../services/user.service");

const getAllUsers = asyncHandler(async (req, res) => {
  const result = await userService.getAllUsers(req.query);
  res.status(200).json(new ApiResponse(200, result, "Users fetched successfully."));
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.status(200).json(new ApiResponse(200, user, "User fetched successfully."));
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body, req.user._id);
  res.status(201).json(new ApiResponse(201, user, "User created successfully."));
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user._id);
  res.status(200).json(new ApiResponse(200, user, "User updated successfully."));
});

const suspendUser = asyncHandler(async (req, res) => {
  const user = await userService.suspendUser(req.params.id, req.user._id);
  const msg = user.status === "suspended" ? "User suspended." : "User reactivated.";
  res.status(200).json(new ApiResponse(200, user, msg));
});

const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, null, "User deleted successfully."));
});

const resetUserPassword = asyncHandler(async (req, res) => {
  await userService.resetUserPassword(req.params.id, req.body.newPassword, req.user._id);
  res.status(200).json(new ApiResponse(200, null, "Password reset successfully."));
});

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  suspendUser,
  deleteUser,
  resetUserPassword,
};