import express from "express";
import { body, validationResult } from "express-validator";
import asyncHandler from "express-async-handler";
import { protect } from "../middleware/auth.js";
import aiService from "../services/aiService.js";
import { logger } from "../utils/logger.js";

const router = express.Router();

// @desc    Analyze text for spam detection
// @route   POST /api/ai/spam-detection
// @access  Private
router.post(
  "/spam-detection",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage(
        "Title is required and must be between 1 and 100 characters"
      ),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage(
        "Description is required and must be between 1 and 1000 characters"
      ),
    body("category")
      .optional()
      .isIn([
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ])
      .withMessage("Invalid category"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category } = req.body;

    try {
      const analysis = await aiService.analyzeSpam({
        title,
        description,
        category: category || "roads",
      });

      res.json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      logger.error("Spam detection failed:", error);
      res.status(500).json({
        success: false,
        message: "Spam detection failed",
      });
    }
  })
);

// @desc    Predict issue category
// @route   POST /api/ai/category-prediction
// @access  Private
router.post(
  "/category-prediction",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage(
        "Title is required and must be between 1 and 100 characters"
      ),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage(
        "Description is required and must be between 1 and 1000 characters"
      ),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description } = req.body;

    try {
      const prediction = await aiService.predictCategory(title, description);

      res.json({
        success: true,
        data: prediction,
      });
    } catch (error) {
      logger.error("Category prediction failed:", error);
      res.status(500).json({
        success: false,
        message: "Category prediction failed",
      });
    }
  })
);

// @desc    Assess issue severity
// @route   POST /api/ai/severity-assessment
// @access  Private
router.post(
  "/severity-assessment",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage(
        "Title is required and must be between 1 and 100 characters"
      ),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage(
        "Description is required and must be between 1 and 1000 characters"
      ),
    body("category")
      .isIn([
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ])
      .withMessage("Category is required"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category } = req.body;

    try {
      const assessment = await aiService.assessSeverity(
        title,
        description,
        category
      );

      res.json({
        success: true,
        data: assessment,
      });
    } catch (error) {
      logger.error("Severity assessment failed:", error);
      res.status(500).json({
        success: false,
        message: "Severity assessment failed",
      });
    }
  })
);

// @desc    Analyze image content
// @route   POST /api/ai/image-analysis
// @access  Private
router.post(
  "/image-analysis",
  protect,
  [body("imageUrl").isURL().withMessage("Valid image URL is required")],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { imageUrl } = req.body;

    try {
      const analysis = await aiService.analyzeImage(imageUrl);

      res.json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      logger.error("Image analysis failed:", error);
      res.status(500).json({
        success: false,
        message: "Image analysis failed",
      });
    }
  })
);

// @desc    Analyze content sentiment and extract keywords
// @route   POST /api/ai/content-analysis
// @access  Private
router.post(
  "/content-analysis",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage(
        "Title is required and must be between 1 and 100 characters"
      ),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage(
        "Description is required and must be between 1 and 1000 characters"
      ),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description } = req.body;

    try {
      const analysis = await aiService.analyzeContent(title, description);

      res.json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      logger.error("Content analysis failed:", error);
      res.status(500).json({
        success: false,
        message: "Content analysis failed",
      });
    }
  })
);

// @desc    Comprehensive issue analysis
// @route   POST /api/ai/issue-analysis
// @access  Private
router.post(
  "/issue-analysis",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage(
        "Title is required and must be between 1 and 100 characters"
      ),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage(
        "Description is required and must be between 1 and 1000 characters"
      ),
    body("category")
      .optional()
      .isIn([
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ])
      .withMessage("Invalid category"),
    body("images").optional().isArray().withMessage("Images must be an array"),
    body("images.*.url")
      .optional()
      .isURL()
      .withMessage("Valid image URL is required"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category, images } = req.body;

    try {
      const analysis = await aiService.analyzeIssue({
        title,
        description,
        category: category || "roads",
        images: images || [],
      });

      res.json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      logger.error("Issue analysis failed:", error);
      res.status(500).json({
        success: false,
        message: "Issue analysis failed",
      });
    }
  })
);

// @desc    Get AI service status
// @route   GET /api/ai/status
// @access  Public
router.get(
  "/status",
  asyncHandler(async (req, res) => {
    const isEnabled = process.env.AI_SPAM_DETECTION_ENABLED === "true";

    res.json({
      success: true,
      data: {
        enabled: isEnabled,
        features: {
          spamDetection: isEnabled,
          categoryPrediction: isEnabled,
          severityAssessment: isEnabled,
          imageAnalysis: isEnabled,
          contentAnalysis: isEnabled,
          duplicateDetection: isEnabled,
        },
        models: {
          textAnalysis: "gpt-3.5-turbo",
          imageAnalysis: "gpt-4-vision-preview",
        },
      },
    });
  })
);

// @desc    Get AI suggestions for issue improvement
// @route   POST /api/ai/suggestions
// @access  Private
router.post(
  "/suggestions",
  protect,
  [
    body("title")
      .isString()
      .isLength({ min: 1, max: 100 })
      .withMessage("Title is required"),
    body("description")
      .isString()
      .isLength({ min: 1, max: 1000 })
      .withMessage("Description is required"),
    body("category")
      .optional()
      .isIn([
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ])
      .withMessage("Invalid category"),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category } = req.body;

    try {
      // This would be a more sophisticated AI prompt for suggestions
      const suggestions = {
        title: {
          improved:
            title.length < 10
              ? `${title} - ${category || "civic issue"}`
              : title,
          suggestions:
            title.length < 10
              ? ["Consider adding more specific details to the title"]
              : [],
        },
        description: {
          improved: description,
          suggestions:
            description.length < 50
              ? ["Add more details about the location and impact"]
              : [],
        },
        category: {
          predicted: category || "roads",
          confidence: 0.8,
        },
        general: [
          "Include specific location details",
          "Add photos if possible",
          "Describe the impact on the community",
          "Mention any safety concerns",
        ],
      };

      res.json({
        success: true,
        data: suggestions,
      });
    } catch (error) {
      logger.error("AI suggestions failed:", error);
      res.status(500).json({
        success: false,
        message: "AI suggestions failed",
      });
    }
  })
);

export default router;
