import express from "express";
import { body, param, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import { protect } from "../middleware/auth.js";
import User from "../models/User.js";
import Issue from "../models/Issue.js";
import { uploadSingleImage } from "../utils/upload.js";
import { logger } from "../utils/logger.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get(
  "/profile",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);

    res.json({
      success: true,
      data: user,
    });
  })
);

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put(
  "/profile",
  [
    body("name")
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage("Name must be between 2 and 50 characters"),
    body("phone")
      .optional()
      .matches(/^\+?[\d\s-()]+$/)
      .withMessage("Please provide a valid phone number"),
    body("location.coordinates")
      .optional()
      .isArray({ min: 2, max: 2 })
      .withMessage("Location coordinates must be an array of 2 numbers"),
    body("preferences.notifications.email")
      .optional()
      .isBoolean()
      .withMessage("Email notification preference must be boolean"),
    body("preferences.notifications.sms")
      .optional()
      .isBoolean()
      .withMessage("SMS notification preference must be boolean"),
    body("preferences.searchRadius")
      .optional()
      .isFloat({ min: 0.1, max: 10 })
      .withMessage("Search radius must be between 0.1 and 10 km"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.user.id);

    // Update fields
    const updateFields = ["name", "phone", "location", "preferences"];
    updateFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    await user.save();

    res.json({
      success: true,
      data: user,
    });
  })
);

// @desc    Upload user avatar
// @route   POST /api/users/avatar
// @access  Private
router.post(
  "/avatar",
  uploadSingleImage,
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image",
      });
    }

    const user = await User.findById(req.user.id);

    // Update avatar
    user.avatar = req.file.path;
    await user.save();

    res.json({
      success: true,
      data: {
        avatar: user.avatar,
      },
    });
  })
);

// @desc    Get user's reported issues
// @route   GET /api/users/issues
// @access  Private
router.get(
  "/issues",
  [
    body("page").optional().isInt({ min: 1 }),
    body("limit").optional().isInt({ min: 1, max: 50 }),
    body("status")
      .optional()
      .isIn(["reported", "in_progress", "resolved", "closed", "rejected"]),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20, status } = req.query;

    // Build query
    const query = { reporter: req.user.id };
    if (status) query.status = status;

    const issues = await Issue.find(query)
      .populate("assignedTo", "name avatar")
      .sort({ createdAt: -1 })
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

// @desc    Get user's voted issues
// @route   GET /api/users/votes
// @access  Private
router.get(
  "/votes",
  [
    body("page").optional().isInt({ min: 1 }),
    body("limit").optional().isInt({ min: 1, max: 50 }),
    body("vote").optional().isIn(["upvote", "downvote"]),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20, vote } = req.query;

    // Build query
    const query = { "votes.user": req.user.id };
    if (vote) query["votes.vote"] = vote;

    const issues = await Issue.find(query)
      .populate("reporter", "name avatar")
      .populate("assignedTo", "name avatar")
      .sort({ createdAt: -1 })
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

// @desc    Get user's flagged issues
// @route   GET /api/users/flags
// @access  Private
router.get(
  "/flags",
  [
    body("page").optional().isInt({ min: 1 }),
    body("limit").optional().isInt({ min: 1, max: 50 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20 } = req.query;

    const issues = await Issue.find({ "flags.user": req.user.id })
      .populate("reporter", "name avatar")
      .populate("assignedTo", "name avatar")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Issue.countDocuments({ "flags.user": req.user.id });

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

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
router.get(
  "/stats",
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    // Get issue statistics
    const totalIssues = await Issue.countDocuments({ reporter: userId });
    const resolvedIssues = await Issue.countDocuments({
      reporter: userId,
      status: "resolved",
    });
    const pendingIssues = await Issue.countDocuments({
      reporter: userId,
      status: { $in: ["reported", "in_progress"] },
    });

    // Get voting statistics
    const upvotedIssues = await Issue.countDocuments({
      "votes.user": userId,
      "votes.vote": "upvote",
    });
    const downvotedIssues = await Issue.countDocuments({
      "votes.user": userId,
      "votes.vote": "downvote",
    });

    // Get flagging statistics
    const flaggedIssues = await Issue.countDocuments({ "flags.user": userId });

    // Get recent activity
    const recentIssues = await Issue.find({ reporter: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    const recentVotes = await Issue.find({ "votes.user": userId })
      .populate("reporter", "name")
      .sort({ "votes.timestamp": -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        issues: {
          total: totalIssues,
          resolved: resolvedIssues,
          pending: pendingIssues,
        },
        votes: {
          upvotes: upvotedIssues,
          downvotes: downvotedIssues,
        },
        flags: flaggedIssues,
        recentIssues,
        recentVotes,
      },
    });
  })
);

// @desc    Get user by ID (public profile)
// @route   GET /api/users/:id
// @access  Public
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Valid user ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.params.id).select(
      "name avatar isVerified stats createdAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Get user's public issues
    const publicIssues = await Issue.find({
      reporter: req.params.id,
      visibility: "public",
    })
      .populate("reporter", "name avatar")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        user,
        recentIssues: publicIssues,
      },
    });
  })
);

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
router.delete(
  "/account",
  [
    body("password")
      .exists()
      .withMessage("Password is required for account deletion"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { password } = req.body;

    const user = await User.findById(req.user.id).select("+password");

    // Verify password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Password is incorrect",
      });
    }

    // Delete user's issues (or anonymize them)
    await Issue.updateMany(
      { reporter: req.user.id },
      {
        reporter: null,
        isAnonymous: true,
        visibility: "hidden",
      }
    );

    // Delete user
    await user.remove();

    res.json({
      success: true,
      message: "Account deleted successfully",
    });
  })
);

// @desc    Export user data
// @route   GET /api/users/export
// @access  Private
router.get(
  "/export",
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    // Get user data
    const user = await User.findById(userId).select("-password");

    // Get user's issues
    const issues = await Issue.find({ reporter: userId })
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    // Get user's votes
    const votedIssues = await Issue.find({ "votes.user": userId })
      .populate("reporter", "name")
      .sort({ createdAt: -1 });

    // Get user's flags
    const flaggedIssues = await Issue.find({ "flags.user": userId })
      .populate("reporter", "name")
      .sort({ createdAt: -1 });

    const exportData = {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        preferences: user.preferences,
        stats: user.stats,
        createdAt: user.createdAt,
      },
      issues: issues.map((issue) => ({
        id: issue._id,
        title: issue.title,
        description: issue.description,
        category: issue.category,
        status: issue.status,
        location: issue.location,
        images: issue.images,
        votes: issue.votes.filter((vote) => vote.user.toString() === userId),
        flags: issue.flags.filter((flag) => flag.user.toString() === userId),
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
      })),
      votedIssues: votedIssues.map((issue) => ({
        issueId: issue._id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        vote: issue.votes.find((vote) => vote.user.toString() === userId),
        createdAt: issue.createdAt,
      })),
      flaggedIssues: flaggedIssues.map((issue) => ({
        issueId: issue._id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        flag: issue.flags.find((flag) => flag.user.toString() === userId),
        createdAt: issue.createdAt,
      })),
      exportDate: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: exportData,
    });
  })
);

export default router;
