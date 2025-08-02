import mongoose from "mongoose";

const statusLogSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ["reported", "in_progress", "resolved", "closed", "rejected"],
    required: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  comment: String,
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
  },
  publicId: String,
  caption: String,
  aiAnalysis: {
    objects: [String],
    confidence: Number,
    isAppropriate: Boolean,
    tags: [String],
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const voteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  vote: {
    type: String,
    enum: ["upvote", "downvote"],
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const flagSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  reason: {
    type: String,
    enum: [
      "spam",
      "inappropriate",
      "duplicate",
      "wrong_location",
      "resolved",
      "other",
    ],
    required: true,
  },
  description: String,
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please add a title"],
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Please add a description"],
      trim: true,
      maxlength: [1000, "Description cannot be more than 1000 characters"],
    },
    category: {
      type: String,
      enum: [
        "roads",
        "lighting",
        "water_supply",
        "cleanliness",
        "public_safety",
        "obstructions",
      ],
      required: [true, "Please select a category"],
    },
    subcategory: {
      type: String,
      trim: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["reported", "in_progress", "resolved", "closed", "rejected"],
      default: "reported",
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: true,
        index: "2dsphere",
      },
      address: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
      landmarks: [String],
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    images: [imageSchema],
    statusLog: [statusLogSchema],
    votes: [voteSchema],
    flags: [flagSchema],
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    estimatedResolutionTime: Date,
    actualResolutionTime: Date,
    aiAnalysis: {
      categoryConfidence: Number,
      severityScore: Number,
      spamProbability: Number,
      duplicateCheck: {
        isDuplicate: Boolean,
        similarIssues: [
          {
            issueId: mongoose.Schema.Types.ObjectId,
            similarity: Number,
          },
        ],
      },
      contentAnalysis: {
        sentiment: String,
        keywords: [String],
        language: String,
      },
    },
    tags: [String],
    priority: {
      type: String,
      enum: ["low", "normal", "high", "urgent"],
      default: "normal",
    },
    visibility: {
      type: String,
      enum: ["public", "hidden", "removed"],
      default: "public",
    },
    isUrgent: {
      type: Boolean,
      default: false,
    },
    requiresImmediateAttention: {
      type: Boolean,
      default: false,
    },
    weatherConditions: {
      temperature: Number,
      weather: String,
      humidity: Number,
    },
    relatedIssues: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Issue",
      },
    ],
    externalReferences: [
      {
        type: String,
        description: String,
      },
    ],
    costEstimate: {
      amount: Number,
      currency: {
        type: String,
        default: "USD",
      },
      description: String,
    },
    department: {
      type: String,
      enum: [
        "public_works",
        "utilities",
        "parks",
        "transportation",
        "emergency",
        "other",
      ],
      default: "public_works",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for vote counts
issueSchema.virtual("upvotes").get(function () {
  return this.votes.filter((vote) => vote.vote === "upvote").length;
});

issueSchema.virtual("downvotes").get(function () {
  return this.votes.filter((vote) => vote.vote === "downvote").length;
});

issueSchema.virtual("voteScore").get(function () {
  return this.upvotes - this.downvotes;
});

// Virtual for flag count
issueSchema.virtual("flagCount").get(function () {
  return this.flags.length;
});

// Virtual for image count
issueSchema.virtual("imageCount").get(function () {
  return this.images.length;
});

// Virtual for resolution time
issueSchema.virtual("resolutionTime").get(function () {
  if (this.actualResolutionTime && this.createdAt) {
    return this.actualResolutionTime - this.createdAt;
  }
  return null;
});

// Virtual for current status duration
issueSchema.virtual("currentStatusDuration").get(function () {
  const currentStatus = this.statusLog[this.statusLog.length - 1];
  if (currentStatus) {
    return Date.now() - currentStatus.timestamp;
  }
  return null;
});

// Indexes
issueSchema.index({ "location.coordinates": "2dsphere" });
issueSchema.index({ status: 1 });
issueSchema.index({ category: 1 });
issueSchema.index({ reporter: 1 });
issueSchema.index({ createdAt: -1 });
issueSchema.index({ priority: 1 });
issueSchema.index({ visibility: 1 });
issueSchema.index({ "aiAnalysis.spamProbability": 1 });

// Compound indexes
issueSchema.index({ status: 1, category: 1 });
issueSchema.index({ status: 1, priority: 1 });
issueSchema.index({ category: 1, severity: 1 });

// Pre-save middleware to update status log
issueSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.statusLog.push({
      status: this.status,
      updatedBy: this.assignedTo || this.reporter,
      timestamp: new Date(),
    });
  }
  next();
});

// Static method to find issues within radius
issueSchema.statics.findWithinRadius = function (
  coordinates,
  radiusKm,
  options = {}
) {
  const query = {
    "location.coordinates": {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: coordinates,
        },
        $maxDistance: radiusKm * 1000, // Convert km to meters
      },
    },
    visibility: "public",
    ...options,
  };

  return this.find(query);
};

// Static method to find similar issues
issueSchema.statics.findSimilar = function (issue, limit = 5) {
  return this.find({
    _id: { $ne: issue._id },
    category: issue.category,
    "location.coordinates": {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: issue.location.coordinates,
        },
        $maxDistance: 1000, // 1km radius
      },
    },
    visibility: "public",
  }).limit(limit);
};

// Instance method to calculate distance from point
issueSchema.methods.calculateDistance = function (coordinates) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = this.toRadians(coordinates[0] - this.location.coordinates[0]);
  const dLon = this.toRadians(coordinates[1] - this.location.coordinates[1]);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.toRadians(this.location.coordinates[0])) *
      Math.cos(this.toRadians(coordinates[0])) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

issueSchema.methods.toRadians = function (degrees) {
  return degrees * (Math.PI / 180);
};

// Instance method to add vote
issueSchema.methods.addVote = function (userId, voteType) {
  // Remove existing vote by this user
  this.votes = this.votes.filter(
    (vote) => vote.user.toString() !== userId.toString()
  );

  // Add new vote
  this.votes.push({
    user: userId,
    vote: voteType,
  });

  return this.save();
};

// Instance method to add flag
issueSchema.methods.addFlag = function (userId, reason, description = "") {
  // Check if user already flagged
  const existingFlag = this.flags.find(
    (flag) => flag.user.toString() === userId.toString()
  );
  if (existingFlag) {
    throw new Error("User has already flagged this issue");
  }

  this.flags.push({
    user: userId,
    reason,
    description,
  });

  // Auto-hide if too many flags
  if (this.flags.length >= 3) {
    this.visibility = "hidden";
  }

  return this.save();
};

export default mongoose.model("Issue", issueSchema);
