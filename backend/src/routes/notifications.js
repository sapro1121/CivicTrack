import express from "express";
import { body, query, param, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import { protect } from "../middleware/auth.js";
import User from "../models/User.js";
import { logger } from "../utils/logger.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 50 }),
    query("read").optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20, read } = req.query;

    // For now, return a simple notification structure
    // In a full implementation, you'd have a Notification model
    const notifications = [
      {
        id: "1",
        type: "issue_update",
        title: "Issue Status Updated",
        message:
          'Your reported issue "Pothole on Main Street" has been resolved.',
        read: false,
        createdAt: new Date(),
        data: {
          issueId: "issue123",
          status: "resolved",
        },
      },
      {
        id: "2",
        type: "new_issue",
        title: "New Issue in Your Area",
        message: "A new issue has been reported near your location.",
        read: true,
        createdAt: new Date(Date.now() - 86400000), // 1 day ago
        data: {
          issueId: "issue456",
          distance: 0.5,
        },
      },
    ];

    // Filter by read status if provided
    let filteredNotifications = notifications;
    if (read !== undefined) {
      filteredNotifications = notifications.filter(
        (n) => n.read === (read === "true")
      );
    }

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedNotifications = filteredNotifications.slice(
      startIndex,
      endIndex
    );

    res.json({
      success: true,
      data: paginatedNotifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filteredNotifications.length,
        pages: Math.ceil(filteredNotifications.length / limit),
      },
    });
  })
);

// @desc    Mark notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
router.patch(
  "/:id/read",
  [param("id").isString().withMessage("Valid notification ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // In a full implementation, you'd update the notification in the database
    logger.info(
      `Marking notification ${req.params.id} as read for user ${req.user.id}`
    );

    res.json({
      success: true,
      message: "Notification marked as read",
    });
  })
);

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
router.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    // In a full implementation, you'd update all notifications for the user
    logger.info(`Marking all notifications as read for user ${req.user.id}`);

    res.json({
      success: true,
      message: "All notifications marked as read",
    });
  })
);

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
router.delete(
  "/:id",
  [param("id").isString().withMessage("Valid notification ID required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // In a full implementation, you'd delete the notification from the database
    logger.info(
      `Deleting notification ${req.params.id} for user ${req.user.id}`
    );

    res.json({
      success: true,
      message: "Notification deleted",
    });
  })
);

// @desc    Get notification preferences
// @route   GET /api/notifications/preferences
// @access  Private
router.get(
  "/preferences",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);

    res.json({
      success: true,
      data: user.preferences.notifications,
    });
  })
);

// @desc    Update notification preferences
// @route   PUT /api/notifications/preferences
// @access  Private
router.put(
  "/preferences",
  [
    body("email")
      .optional()
      .isBoolean()
      .withMessage("Email preference must be boolean"),
    body("sms")
      .optional()
      .isBoolean()
      .withMessage("SMS preference must be boolean"),
    body("push")
      .optional()
      .isBoolean()
      .withMessage("Push preference must be boolean"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.user.id);

    // Update notification preferences
    if (req.body.email !== undefined) {
      user.preferences.notifications.email = req.body.email;
    }
    if (req.body.sms !== undefined) {
      user.preferences.notifications.sms = req.body.sms;
    }
    if (req.body.push !== undefined) {
      user.preferences.notifications.push = req.body.push;
    }

    await user.save();

    res.json({
      success: true,
      data: user.preferences.notifications,
    });
  })
);

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
router.get(
  "/unread-count",
  asyncHandler(async (req, res) => {
    // In a full implementation, you'd count unread notifications from the database
    const unreadCount = 5; // Mock count

    res.json({
      success: true,
      data: {
        unreadCount,
      },
    });
  })
);

export default router;
