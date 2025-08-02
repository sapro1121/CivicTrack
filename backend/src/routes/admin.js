import express from "express";
import { body, query, param, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import { protect, authorize } from "../middleware/auth.js";
import Issue from "../models/Issue.js";
import User from "../models/User.js";
import { sendAdminFlagNotification } from "../utils/email.js";
import { logger } from "../utils/logger.js";

const router = express.Router();

// All routes require admin authorization
router.use(protect, authorize("admin"));

// @desc    Get all issues (admin view)
// @route   GET /api/admin/issues
// @access  Private (Admin)
router.get(
  "/issues",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("status")
      .optional()
      .isIn(["reported", "in_progress", "resolved", "closed", "rejected"]),
    query("category")
      .optional()
      .isIn([
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ]),
    query("visibility").optional().isIn(["public", "hidden", "removed"]),
    query("flagged").optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      page = 1,
      limit = 20,
      status,
      category,
      visibility,
      flagged,
      sort = "createdAt",
    } = req.query;

    // Build query
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (visibility) query.visibility = visibility;
    if (flagged === "true") query["flags.0"] = { $exists: true };

    // Execute query
    const issues = await Issue.find(query)
      .populate("reporter", "name email avatar")
      .populate("assignedTo", "name email avatar")
      .populate("flags.user", "name email")
      .sort({ [sort]: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Issue.countDocuments(query);

    res.json({
      success: true,
      data: issues,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  })
);

// @desc    Get flagged issues
// @route   GET /api/admin/issues/flagged
// @access  Private (Admin)
router.get(
  "/issues/flagged",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20 } = req.query;

    const issues = await Issue.find({ "flags.0": { $exists: true } })
      .populate("reporter", "name email avatar")
      .populate("flags.user", "name email")
      .sort({ "flags.length": -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Issue.countDocuments({ "flags.0": { $exists: true } });

    res.json({
      success: true,
      data: issues,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  })
);

// @desc    Update issue visibility
// @route   PATCH /api/admin/issues/:id/visibility
// @access  Private (Admin)
router.patch(
  "/issues/:id/visibility",
  [
    param("id").isMongoId().withMessage("Valid issue ID required"),
    body("visibility")
      .isIn(["public", "hidden", "removed"])
      .withMessage("Invalid visibility status"),
    body("reason")
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage("Reason too long"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { visibility, reason } = req.body;

    const issue = await Issue.findById(req.params.id).populate(
      "reporter",
      "name email"
    );

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    issue.visibility = visibility;

    // Add to status log
    issue.statusLog.push({
      status: issue.status,
      updatedBy: req.user.id,
      comment: `Visibility changed to ${visibility}${
        reason ? `: ${reason}` : ""
      }`,
      timestamp: new Date(),
    });

    await issue.save();

    // Notify reporter if issue is hidden/removed
    if (
      (visibility === "hidden" || visibility === "removed") &&
      issue.reporter
    ) {
      try {
        await sendAdminFlagNotification(issue, issue.flags.length);
      } catch (error) {
        logger.error("Failed to send admin notification:", error);
      }
    }

    res.json({
      success: true,
      data: issue,
    });
  })
);

// @desc    Assign issue to user
// @route   PATCH /api/admin/issues/:id/assign
// @access  Private (Admin)
router.patch(
  "/issues/:id/assign",
  [
    param("id").isMongoId().withMessage("Valid issue ID required"),
    body("assignedTo").isMongoId().withMessage("Valid user ID required"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { assignedTo } = req.body;

    // Check if user exists and has appropriate role
    const user = await User.findById(assignedTo);
    if (!user || !["admin", "moderator"].includes(user.role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user or user does not have appropriate permissions",
      });
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    issue.assignedTo = assignedTo;

    // Add to status log
    issue.statusLog.push({
      status: issue.status,
      updatedBy: req.user.id,
      comment: `Assigned to ${user.name}`,
      timestamp: new Date(),
    });

    await issue.save();

    await issue.populate("assignedTo", "name email avatar");

    res.json({
      success: true,
      data: issue,
    });
  })
);

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
router.get(
  "/users",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("role").optional().isIn(["user", "admin", "moderator"]),
    query("isBanned").optional().isBoolean(),
    query("isVerified").optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      page = 1,
      limit = 20,
      role,
      isBanned,
      isVerified,
      sort = "createdAt",
    } = req.query;

    // Build query
    const query = {};
    if (role) query.role = role;
    if (isBanned !== undefined) query.isBanned = isBanned;
    if (isVerified !== undefined) query.isVerified = isVerified;

    const users = await User.find(query)
      .select("-password")
      .sort({ [sort]: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  })
);

// @desc    Ban/unban user
// @route   PATCH /api/admin/users/:id/ban
// @access  Private (Admin)
router.patch(
  "/users/:id/ban",
  [
    param("id").isMongoId().withMessage("Valid user ID required"),
    body("isBanned").isBoolean().withMessage("isBanned must be boolean"),
    body("banReason")
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage("Ban reason too long"),
    body("banExpiresAt")
      .optional()
      .isISO8601()
      .withMessage("Invalid date format"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { isBanned, banReason, banExpiresAt } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent banning other admins
    if (user.role === "admin" && req.user.id !== user.id) {
      return res.status(403).json({
        success: false,
        message: "Cannot ban other admin users",
      });
    }

    user.isBanned = isBanned;
    user.banReason = banReason;
    user.banExpiresAt = banExpiresAt ? new Date(banExpiresAt) : undefined;

    await user.save();

    res.json({
      success: true,
      data: user,
    });
  })
);

// @desc    Update user role
// @route   PATCH /api/admin/users/:id/role
// @access  Private (Admin)
router.patch(
  "/users/:id/role",
  [
    param("id").isMongoId().withMessage("Valid user ID required"),
    body("role")
      .isIn(["user", "admin", "moderator"])
      .withMessage("Invalid role"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent changing own role
    if (req.user.id === user.id) {
      return res.status(403).json({
        success: false,
        message: "Cannot change your own role",
      });
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      data: user,
    });
  })
);

// @desc    Get analytics dashboard
// @route   GET /api/admin/analytics
// @access  Private (Admin)
router.get(
  "/analytics",
  asyncHandler(async (req, res) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get issue statistics
    const totalIssues = await Issue.countDocuments();
    const issuesThisMonth = await Issue.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });
    const resolvedIssues = await Issue.countDocuments({ status: "resolved" });
    const pendingIssues = await Issue.countDocuments({
      status: { $in: ["reported", "in_progress"] },
    });
    const flaggedIssues = await Issue.countDocuments({
      "flags.0": { $exists: true },
    });

    // Get user statistics
    const totalUsers = await User.countDocuments();
    const usersThisMonth = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const bannedUsers = await User.countDocuments({ isBanned: true });

    // Get category breakdown
    const categoryStats = await Issue.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] },
          },
        },
      },
    ]);

    // Get status breakdown
    const statusStats = await Issue.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent activity
    const recentIssues = await Issue.find()
      .populate("reporter", "name")
      .sort({ createdAt: -1 })
      .limit(10);

    const recentUsers = await User.find()
      .select("name email createdAt")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        issues: {
          total: totalIssues,
          thisMonth: issuesThisMonth,
          resolved: resolvedIssues,
          pending: pendingIssues,
          flagged: flaggedIssues,
        },
        users: {
          total: totalUsers,
          thisMonth: usersThisMonth,
          verified: verifiedUsers,
          banned: bannedUsers,
        },
        categories: categoryStats,
        statuses: statusStats,
        recentIssues,
        recentUsers,
      },
    });
  })
);

// @desc    Get issue trends
// @route   GET /api/admin/analytics/trends
// @access  Private (Admin)
router.get(
  "/analytics/trends",
  [
    query("days")
      .optional()
      .isInt({ min: 7, max: 365 })
      .withMessage("Days must be between 7 and 365"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const days = parseInt(req.query.days) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Daily issue trends
    const dailyIssues = await Issue.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Category trends
    const categoryTrends = await Issue.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            category: "$category",
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.date": 1 },
      },
    ]);

    res.json({
      success: true,
      data: {
        dailyIssues,
        categoryTrends,
      },
    });
  })
);

export default router;
