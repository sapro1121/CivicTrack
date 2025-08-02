import express from "express";
import { query, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import Issue from "../models/Issue.js";
import User from "../models/User.js";

const router = express.Router();

// @desc    Get public analytics
// @route   GET /api/analytics
// @access  Public
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get basic statistics
    const totalIssues = await Issue.countDocuments({ visibility: "public" });
    const issuesThisMonth = await Issue.countDocuments({
      visibility: "public",
      createdAt: { $gte: thirtyDaysAgo },
    });
    const resolvedIssues = await Issue.countDocuments({
      visibility: "public",
      status: "resolved",
    });
    const totalUsers = await User.countDocuments({ isBanned: false });

    // Get category breakdown
    const categoryStats = await Issue.aggregate([
      {
        $match: { visibility: "public" },
      },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] },
          },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get status breakdown
    const statusStats = await Issue.aggregate([
      {
        $match: { visibility: "public" },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get recent public issues
    const recentIssues = await Issue.find({ visibility: "public" })
      .populate("reporter", "name")
      .sort({ createdAt: -1 })
      .limit(10)
      .select("title category status createdAt");

    res.json({
      success: true,
      data: {
        overview: {
          totalIssues,
          issuesThisMonth,
          resolvedIssues,
          totalUsers,
          resolutionRate:
            totalIssues > 0
              ? Math.round((resolvedIssues / totalIssues) * 100)
              : 0,
        },
        categories: categoryStats,
        statuses: statusStats,
        recentIssues,
      },
    });
  })
);

// @desc    Get analytics by location
// @route   GET /api/analytics/location
// @access  Public
router.get(
  "/location",
  [
    query("latitude").isFloat().withMessage("Valid latitude required"),
    query("longitude").isFloat().withMessage("Valid longitude required"),
    query("radius")
      .optional()
      .isFloat({ min: 0.1, max: 10 })
      .withMessage("Radius must be between 0.1 and 10 km"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { latitude, longitude, radius = 3 } = req.query;
    const coordinates = [parseFloat(longitude), parseFloat(latitude)];
    const maxDistance = Math.min(parseFloat(radius), 5);

    // Get issues within radius
    const issuesInArea = await Issue.find({
      "location.coordinates": {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: coordinates,
          },
          $maxDistance: maxDistance * 1000,
        },
      },
      visibility: "public",
    });

    // Calculate statistics for the area
    const totalIssues = issuesInArea.length;
    const resolvedIssues = issuesInArea.filter(
      (issue) => issue.status === "resolved"
    ).length;
    const pendingIssues = issuesInArea.filter((issue) =>
      ["reported", "in_progress"].includes(issue.status)
    ).length;

    // Category breakdown for the area
    const categoryBreakdown = {};
    issuesInArea.forEach((issue) => {
      categoryBreakdown[issue.category] =
        (categoryBreakdown[issue.category] || 0) + 1;
    });

    // Status breakdown for the area
    const statusBreakdown = {};
    issuesInArea.forEach((issue) => {
      statusBreakdown[issue.status] = (statusBreakdown[issue.status] || 0) + 1;
    });

    // Recent issues in the area
    const recentIssues = issuesInArea
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map((issue) => ({
        id: issue._id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        createdAt: issue.createdAt,
      }));

    res.json({
      success: true,
      data: {
        location: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radius: maxDistance,
        },
        statistics: {
          totalIssues,
          resolvedIssues,
          pendingIssues,
          resolutionRate:
            totalIssues > 0
              ? Math.round((resolvedIssues / totalIssues) * 100)
              : 0,
        },
        categories: Object.entries(categoryBreakdown).map(
          ([category, count]) => ({
            category,
            count,
          })
        ),
        statuses: Object.entries(statusBreakdown).map(([status, count]) => ({
          status,
          count,
        })),
        recentIssues,
      },
    });
  })
);

// @desc    Get trends data
// @route   GET /api/analytics/trends
// @access  Public
router.get(
  "/trends",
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
          visibility: "public",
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
          visibility: "public",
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

    // Resolution trends
    const resolutionTrends = await Issue.aggregate([
      {
        $match: {
          visibility: "public",
          status: "resolved",
          actualResolutionTime: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$actualResolutionTime",
            },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    res.json({
      success: true,
      data: {
        period: {
          days,
          startDate,
          endDate: new Date(),
        },
        dailyIssues,
        categoryTrends,
        resolutionTrends,
      },
    });
  })
);

// @desc    Get top categories
// @route   GET /api/analytics/top-categories
// @access  Public
router.get(
  "/top-categories",
  [
    query("limit")
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage("Limit must be between 1 and 20"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const limit = parseInt(req.query.limit) || 10;

    const topCategories = await Issue.aggregate([
      {
        $match: { visibility: "public" },
      },
      {
        $group: {
          _id: "$category",
          totalIssues: { $sum: 1 },
          resolvedIssues: {
            $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] },
          },
          avgResolutionTime: {
            $avg: {
              $cond: [
                { $eq: ["$status", "resolved"] },
                { $subtract: ["$actualResolutionTime", "$createdAt"] },
                null,
              ],
            },
          },
        },
      },
      {
        $addFields: {
          resolutionRate: {
            $cond: [
              { $gt: ["$totalIssues", 0] },
              {
                $multiply: [
                  { $divide: ["$resolvedIssues", "$totalIssues"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { totalIssues: -1 },
      },
      {
        $limit: limit,
      },
    ]);

    res.json({
      success: true,
      data: topCategories,
    });
  })
);

// @desc    Get user activity statistics
// @route   GET /api/analytics/user-activity
// @access  Public
router.get(
  "/user-activity",
  asyncHandler(async (req, res) => {
    // Get top reporters
    const topReporters = await Issue.aggregate([
      {
        $match: { visibility: "public" },
      },
      {
        $group: {
          _id: "$reporter",
          issueCount: { $sum: 1 },
          resolvedCount: {
            $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          name: "$user.name",
          issueCount: 1,
          resolvedCount: 1,
          resolutionRate: {
            $cond: [
              { $gt: ["$issueCount", 0] },
              {
                $multiply: [
                  { $divide: ["$resolvedCount", "$issueCount"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $sort: { issueCount: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // Get user registration trends
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const userRegistrationTrends = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
          isBanned: false,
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

    res.json({
      success: true,
      data: {
        topReporters,
        userRegistrationTrends,
      },
    });
  })
);

export default router;
