import express from "express";
import { body, query, param, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import { protect, authorize } from "../middleware/auth.js";
import Issue from "../models/Issue.js";
import User from "../models/User.js";
import aiService from "../services/aiService.js";
import { uploadImages, deleteImage } from "../utils/upload.js";
import { logger } from "../utils/logger.js";

const router = express.Router();

// Validation middleware
const validateIssue = [
  body("title")
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage("Title must be between 5 and 100 characters"),
  body("description")
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage("Description must be between 10 and 1000 characters"),
  body("category")
    .isIn([
      "roads",
      "lighting",
      "water_supply",
      "cleanliness",
      "public_safety",
      "obstructions",
    ])
    .withMessage("Invalid category"),
  body("location.coordinates")
    .isArray({ min: 2, max: 2 })
    .withMessage("Location coordinates must be an array of 2 numbers"),
  body("location.coordinates.*")
    .isFloat()
    .withMessage("Coordinates must be valid numbers"),
];

// @desc    Get all issues within user's radius
// @route   GET /api/issues
// @access  Public
router.get(
  "/",
  [
    query("latitude").isFloat().withMessage("Valid latitude required"),
    query("longitude").isFloat().withMessage("Valid longitude required"),
    query("radius")
      .optional()
      .isFloat({ min: 0.1, max: 10 })
      .withMessage("Radius must be between 0.1 and 10 km"),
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
    query("status")
      .optional()
      .isIn(["reported", "in_progress", "resolved", "closed", "rejected"]),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 50 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      latitude,
      longitude,
      radius = 3,
      category,
      status,
      page = 1,
      limit = 20,
      sort = "createdAt",
    } = req.query;

    const coordinates = [parseFloat(longitude), parseFloat(latitude)];
    const maxDistance = Math.min(parseFloat(radius), 5); // Cap at 5km

    // Build query
    const query = {
      "location.coordinates": {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: coordinates,
          },
          $maxDistance: maxDistance * 1000, // Convert to meters
        },
      },
      visibility: "public",
    };

    if (category) query.category = category;
    if (status) query.status = status;

    // Execute query
    const issues = await Issue.find(query)
      .populate("reporter", "name avatar isVerified")
      .populate("assignedTo", "name avatar")
      .sort({ [sort]: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Add distance to each issue
    const issuesWithDistance = issues.map((issue) => {
      const distance = calculateDistance(
        coordinates,
        issue.location.coordinates
      );
      return { ...issue, distance: Math.round(distance * 100) / 100 };
    });

    // Get total count
    const total = await Issue.countDocuments(query);

    res.json({
      success: true,
      data: issuesWithDistance,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  })
);

// @desc    Get single issue
// @route   GET /api/issues/:id
// @access  Public
router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Valid issue ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const issue = await Issue.findById(req.params.id)
      .populate("reporter", "name avatar isVerified")
      .populate("assignedTo", "name avatar")
      .populate("statusLog.updatedBy", "name avatar")
      .populate("votes.user", "name avatar")
      .populate("flags.user", "name avatar");

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Add distance if user location provided
    if (req.query.latitude && req.query.longitude) {
      const coordinates = [
        parseFloat(req.query.longitude),
        parseFloat(req.query.latitude),
      ];
      issue.distance = calculateDistance(
        coordinates,
        issue.location.coordinates
      );
    }

    res.json({
      success: true,
      data: issue,
    });
  })
);

// @desc    Create new issue
// @route   POST /api/issues
// @access  Private
router.post(
  "/",
  protect,
  uploadImages.array("images", 35),
  validateIssue,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      category,
      subcategory,
      severity,
      isAnonymous,
      location,
    } = req.body;

    // Check if user is banned
    if (req.user.isBanned) {
      return res.status(403).json({
        success: false,
        message: "Your account has been banned from reporting issues",
      });
    }

    // Process uploaded images
    const images = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        images.push({
          url: file.path,
          publicId: file.filename,
          caption: "",
        });
      }
    }

    // Create issue data
    const issueData = {
      title,
      description,
      category,
      subcategory,
      severity: severity || "medium",
      location,
      reporter: req.user.id,
      isAnonymous: isAnonymous === "true",
      images,
    };

    // AI Analysis
    let aiAnalysis = {};
    try {
      aiAnalysis = await aiService.analyzeIssue(issueData);

      // Update issue data with AI insights
      if (aiAnalysis.categoryPrediction.confidence > 0.7) {
        issueData.category = aiAnalysis.categoryPrediction.category;
      }

      if (aiAnalysis.severityAssessment.score > 0.7) {
        issueData.severity = aiAnalysis.severityAssessment.severity;
        issueData.requiresImmediateAttention =
          aiAnalysis.severityAssessment.requiresImmediateAttention;
      }

      issueData.aiAnalysis = {
        categoryConfidence: aiAnalysis.categoryPrediction.confidence,
        severityScore: aiAnalysis.severityAssessment.score,
        spamProbability: aiAnalysis.spamAnalysis.spamProbability,
        duplicateCheck: aiAnalysis.duplicateCheck,
        contentAnalysis: aiAnalysis.contentAnalysis,
      };

      // Auto-hide if high spam probability
      if (aiAnalysis.spamAnalysis.spamProbability > 0.8) {
        issueData.visibility = "hidden";
      }
    } catch (error) {
      logger.error("AI analysis failed:", error);
    }

    // Create the issue
    const issue = await Issue.create(issueData);

    // Update user stats
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { "stats.issuesReported": 1 },
      $set: { "stats.lastActive": new Date() },
    });

    // Populate reporter info
    await issue.populate("reporter", "name avatar isVerified");

    res.status(201).json({
      success: true,
      data: issue,
      aiAnalysis: aiAnalysis,
    });
  })
);

// @desc    Update issue
// @route   PUT /api/issues/:id
// @access  Private (reporter or admin)
router.put(
  "/:id",
  protect,
  [param("id").isMongoId().withMessage("Valid issue ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Check permissions
    if (
      issue.reporter.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this issue",
      });
    }

    // Update fields
    const updateFields = ["title", "description", "subcategory", "severity"];
    updateFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        issue[field] = req.body[field];
      }
    });

    await issue.save();

    res.json({
      success: true,
      data: issue,
    });
  })
);

// @desc    Update issue status
// @route   PATCH /api/issues/:id/status
// @access  Private (admin/moderator)
router.patch(
  "/:id/status",
  protect,
  authorize("admin", "moderator"),
  [
    param("id").isMongoId().withMessage("Valid issue ID required"),
    body("status")
      .isIn(["reported", "in_progress", "resolved", "closed", "rejected"])
      .withMessage("Invalid status"),
    body("comment")
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage("Comment too long"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, comment } = req.body;

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Update status
    issue.status = status;

    // Add to status log
    issue.statusLog.push({
      status,
      updatedBy: req.user.id,
      comment,
      timestamp: new Date(),
    });

    // Set resolution time if resolved
    if (status === "resolved") {
      issue.actualResolutionTime = new Date();
    }

    await issue.save();

    // Populate for response
    await issue.populate("reporter", "name email");
    await issue.populate("statusLog.updatedBy", "name avatar");

    res.json({
      success: true,
      data: issue,
    });
  })
);

// @desc    Vote on issue
// @route   POST /api/issues/:id/vote
// @access  Private
router.post(
  "/:id/vote",
  protect,
  [
    param("id").isMongoId().withMessage("Valid issue ID required"),
    body("vote").isIn(["upvote", "downvote"]).withMessage("Invalid vote type"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { vote } = req.body;

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Add vote
    await issue.addVote(req.user.id, vote);

    res.json({
      success: true,
      data: {
        upvotes: issue.upvotes,
        downvotes: issue.downvotes,
        voteScore: issue.voteScore,
      },
    });
  })
);

// @desc    Flag issue
// @route   POST /api/issues/:id/flag
// @access  Private
router.post(
  "/:id/flag",
  protect,
  [
    param("id").isMongoId().withMessage("Valid issue ID required"),
    body("reason")
      .isIn([
        "spam",
        "inappropriate",
        "duplicate",
        "wrong_location",
        "resolved",
        "other",
      ])
      .withMessage("Invalid flag reason"),
    body("description")
      .optional()
      .isString()
      .isLength({ max: 500 })
      .withMessage("Description too long"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { reason, description } = req.body;

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Add flag
    await issue.addFlag(req.user.id, reason, description);

    res.json({
      success: true,
      data: {
        flagCount: issue.flagCount,
        visibility: issue.visibility,
      },
    });
  })
);

// @desc    Delete issue
// @route   DELETE /api/issues/:id
// @access  Private (reporter or admin)
router.delete(
  "/:id",
  protect,
  [param("id").isMongoId().withMessage("Valid issue ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: "Issue not found",
      });
    }

    // Check permissions
    if (
      issue.reporter.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this issue",
      });
    }

    // Delete associated images
    if (issue.images && issue.images.length > 0) {
      for (const image of issue.images) {
        if (image.publicId) {
          await deleteImage(image.publicId);
        }
      }
    }

    await issue.remove();

    res.json({
      success: true,
      message: "Issue deleted successfully",
    });
  })
);

// @desc    Get issues by user
// @route   GET /api/issues/user/:userId
// @access  Public
router.get(
  "/user/:userId",
  [
    param("userId").isMongoId().withMessage("Valid user ID required"),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 50 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20 } = req.query;

    const issues = await Issue.find({
      reporter: req.params.userId,
      visibility: "public",
    })
      .populate("reporter", "name avatar isVerified")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Issue.countDocuments({
      reporter: req.params.userId,
      visibility: "public",
    });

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

// Helper function to calculate distance
function calculateDistance(coord1, coord2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(coord2[0] - coord1[0]);
  const dLon = toRadians(coord2[1] - coord1[1]);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1[0])) *
      Math.cos(toRadians(coord2[0])) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

export default router;
