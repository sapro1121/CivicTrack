import OpenAI from "openai";
import { logger } from "../utils/logger.js";
import Issue from "../models/Issue.js";

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    this.isEnabled = process.env.AI_SPAM_DETECTION_ENABLED === "true";

    if (!this.isEnabled) {
      logger.warn("AI services are disabled");
    }
  }

  // Analyze issue content for spam detection
  async analyzeSpam(issueData) {
    if (!this.isEnabled) {
      return { spamProbability: 0.1, isSpam: false };
    }

    try {
      const prompt = `
        Analyze the following civic issue report for potential spam or inappropriate content.
        
        Title: ${issueData.title}
        Description: ${issueData.description}
        Category: ${issueData.category}
        
        Consider the following factors:
        1. Relevance to civic issues
        2. Appropriate language and tone
        3. Specificity and detail level
        4. Potential commercial or promotional content
        5. Repetitive or automated patterns
        
        Respond with a JSON object containing:
        {
          "spamProbability": float (0.0 to 1.0),
          "isSpam": boolean,
          "reasoning": "string explaining the analysis",
          "confidence": float (0.0 to 1.0)
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 500,
      });

      const analysis = JSON.parse(response.choices[0].message.content);

      logger.info(
        `Spam analysis completed for issue: ${analysis.spamProbability}`
      );

      return analysis;
    } catch (error) {
      logger.error("Error in spam analysis:", error);
      return { spamProbability: 0.1, isSpam: false, confidence: 0.5 };
    }
  }

  // Predict issue category based on content
  async predictCategory(title, description) {
    if (!this.isEnabled) {
      return { category: "roads", confidence: 0.5 };
    }

    try {
      const prompt = `
        Analyze the following civic issue and predict the most appropriate category.
        
        Title: ${title}
        Description: ${description}
        
        Available categories:
        - roads: potholes, road damage, traffic signs, street lighting
        - lighting: broken street lights, flickering lights, dark areas
        - water_supply: water leaks, low pressure, water quality issues
        - cleanliness: garbage, overflowing bins, litter, graffiti
        - public_safety: open manholes, exposed wiring, dangerous structures
        - obstructions: fallen trees, debris, blocked pathways
        
        Respond with a JSON object:
        {
          "category": "string (one of the available categories)",
          "confidence": float (0.0 to 1.0),
          "reasoning": "string explaining the choice"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 300,
      });

      const prediction = JSON.parse(response.choices[0].message.content);

      logger.info(
        `Category prediction: ${prediction.category} (${prediction.confidence})`
      );

      return prediction;
    } catch (error) {
      logger.error("Error in category prediction:", error);
      return { category: "roads", confidence: 0.5 };
    }
  }

  // Assess issue severity
  async assessSeverity(title, description, category) {
    if (!this.isEnabled) {
      return { severity: "medium", score: 0.5 };
    }

    try {
      const prompt = `
        Assess the severity of this civic issue:
        
        Title: ${title}
        Description: ${description}
        Category: ${category}
        
        Consider:
        1. Public safety impact
        2. Infrastructure damage level
        3. Number of people affected
        4. Urgency for resolution
        5. Potential for escalation
        
        Severity levels:
        - low: Minor inconvenience, cosmetic issues
        - medium: Noticeable problem, moderate impact
        - high: Significant problem, affects many people
        - critical: Dangerous situation, immediate attention required
        
        Respond with JSON:
        {
          "severity": "string (low/medium/high/critical)",
          "score": float (0.0 to 1.0),
          "reasoning": "string explaining the assessment",
          "requiresImmediateAttention": boolean
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 400,
      });

      const assessment = JSON.parse(response.choices[0].message.content);

      logger.info(
        `Severity assessment: ${assessment.severity} (${assessment.score})`
      );

      return assessment;
    } catch (error) {
      logger.error("Error in severity assessment:", error);
      return {
        severity: "medium",
        score: 0.5,
        requiresImmediateAttention: false,
      };
    }
  }

  // Analyze image content
  async analyzeImage(imageUrl) {
    if (!this.isEnabled) {
      return { objects: [], isAppropriate: true, confidence: 0.5 };
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this image of a civic issue. Identify objects, assess if it's appropriate for a civic reporting platform, and provide relevant tags. Focus on infrastructure, safety, and community issues.",
              },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],
        max_tokens: 500,
      });

      const analysis = response.choices[0].message.content;

      // Parse the analysis to extract structured data
      const objects = this.extractObjects(analysis);
      const isAppropriate = this.checkAppropriateness(analysis);
      const tags = this.extractTags(analysis);

      logger.info(
        `Image analysis completed: ${objects.length} objects detected`
      );

      return {
        objects,
        isAppropriate,
        confidence: 0.8,
        tags,
        analysis,
      };
    } catch (error) {
      logger.error("Error in image analysis:", error);
      return { objects: [], isAppropriate: true, confidence: 0.5 };
    }
  }

  // Check for duplicate issues
  async checkDuplicates(issueData) {
    if (!this.isEnabled) {
      return { isDuplicate: false, similarIssues: [] };
    }

    try {
      // Find similar issues in the same area
      const similarIssues = await Issue.findSimilar(issueData, 10);

      if (similarIssues.length === 0) {
        return { isDuplicate: false, similarIssues: [] };
      }

      // Use AI to assess similarity
      const prompt = `
        Compare this new issue with existing similar issues and determine if it's a duplicate:
        
        New Issue:
        Title: ${issueData.title}
        Description: ${issueData.description}
        Category: ${issueData.category}
        
        Similar Issues:
        ${similarIssues
          .map(
            (issue, index) => `
          Issue ${index + 1}:
          Title: ${issue.title}
          Description: ${issue.description}
          Category: ${issue.category}
          Status: ${issue.status}
        `
          )
          .join("\n")}
        
        Consider:
        1. Same problem in same location
        2. Similar descriptions and context
        3. Time proximity (recent reports)
        4. Resolution status of existing issues
        
        Respond with JSON:
        {
          "isDuplicate": boolean,
          "mostSimilarIssue": "issue_id or null",
          "similarityScore": float (0.0 to 1.0),
          "reasoning": "string"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 400,
      });

      const duplicateCheck = JSON.parse(response.choices[0].message.content);

      logger.info(
        `Duplicate check: ${duplicateCheck.isDuplicate} (${duplicateCheck.similarityScore})`
      );

      return {
        isDuplicate: duplicateCheck.isDuplicate,
        similarIssues: similarIssues.map((issue) => ({
          issueId: issue._id,
          similarity: duplicateCheck.similarityScore,
        })),
      };
    } catch (error) {
      logger.error("Error in duplicate check:", error);
      return { isDuplicate: false, similarIssues: [] };
    }
  }

  // Analyze content sentiment and extract keywords
  async analyzeContent(title, description) {
    if (!this.isEnabled) {
      return { sentiment: "neutral", keywords: [], language: "en" };
    }

    try {
      const prompt = `
        Analyze the content of this civic issue report:
        
        Title: ${title}
        Description: ${description}
        
        Provide analysis in JSON format:
        {
          "sentiment": "string (positive/negative/neutral)",
          "keywords": ["array", "of", "relevant", "keywords"],
          "language": "string (language code)",
          "urgency": "string (low/medium/high)",
          "emotion": "string (frustrated/concerned/neutral/positive)"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 300,
      });

      const analysis = JSON.parse(response.choices[0].message.content);

      logger.info(
        `Content analysis: ${analysis.sentiment} sentiment, ${analysis.keywords.length} keywords`
      );

      return analysis;
    } catch (error) {
      logger.error("Error in content analysis:", error);
      return { sentiment: "neutral", keywords: [], language: "en" };
    }
  }

  // Helper methods
  extractObjects(analysis) {
    // Simple extraction - in production, use more sophisticated parsing
    const objectKeywords = [
      "pothole",
      "street light",
      "garbage",
      "water leak",
      "manhole",
      "tree",
      "debris",
    ];
    return objectKeywords.filter((keyword) =>
      analysis.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  checkAppropriateness(analysis) {
    const inappropriateKeywords = [
      "inappropriate",
      "offensive",
      "spam",
      "advertisement",
    ];
    return !inappropriateKeywords.some((keyword) =>
      analysis.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  extractTags(analysis) {
    // Extract relevant tags from analysis
    const tagKeywords = [
      "infrastructure",
      "safety",
      "maintenance",
      "damage",
      "repair",
    ];
    return tagKeywords.filter((keyword) =>
      analysis.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  // Comprehensive issue analysis
  async analyzeIssue(issueData) {
    const results = {
      spamAnalysis: await this.analyzeSpam(issueData),
      categoryPrediction: await this.predictCategory(
        issueData.title,
        issueData.description
      ),
      severityAssessment: await this.assessSeverity(
        issueData.title,
        issueData.description,
        issueData.category
      ),
      contentAnalysis: await this.analyzeContent(
        issueData.title,
        issueData.description
      ),
      duplicateCheck: await this.checkDuplicates(issueData),
    };

    // Process images if provided
    if (issueData.images && issueData.images.length > 0) {
      results.imageAnalysis = [];
      for (const image of issueData.images) {
        const imageAnalysis = await this.analyzeImage(image.url);
        results.imageAnalysis.push(imageAnalysis);
      }
    }

    return results;
  }
}

export default new AIService();
