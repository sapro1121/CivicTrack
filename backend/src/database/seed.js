import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../models/User.js";
import Issue from "../models/Issue.js";
import { logger } from "../utils/logger.js";

dotenv.config();

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(
      process.env.MONGODB_URI || process.env.MONGODB_URI_PROD
    );
    logger.info("Connected to database for seeding");

    // Clear existing data
    await User.deleteMany({});
    await Issue.deleteMany({});
    logger.info("Cleared existing data");

    // Create admin user
    const adminPassword = await bcrypt.hash("admin123", 12);
    const adminUser = await User.create({
      name: "Admin User",
      email: "admin@civicroadtrack.com",
      password: adminPassword,
      role: "admin",
      isVerified: true,
      location: {
        type: "Point",
        coordinates: [-74.006, 40.7128], // New York coordinates
        address: "123 Admin Street",
        city: "New York",
        state: "NY",
        country: "USA",
        zipCode: "10001",
      },
      preferences: {
        notifications: {
          email: true,
          sms: false,
          push: true,
        },
        searchRadius: 5,
        language: "en",
        theme: "auto",
      },
    });

    // Create moderator user
    const moderatorPassword = await bcrypt.hash("moderator123", 12);
    const moderatorUser = await User.create({
      name: "Moderator User",
      email: "moderator@civicroadtrack.com",
      password: moderatorPassword,
      role: "moderator",
      isVerified: true,
      location: {
        type: "Point",
        coordinates: [-74.006, 40.7128],
        address: "456 Moderator Ave",
        city: "New York",
        state: "NY",
        country: "USA",
        zipCode: "10002",
      },
    });

    // Create regular users
    const userPassword = await bcrypt.hash("user123", 12);
    const users = await User.create([
      {
        name: "John Doe",
        email: "john@example.com",
        password: userPassword,
        role: "user",
        isVerified: true,
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "789 Main Street",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10003",
        },
        stats: {
          issuesReported: 3,
          issuesResolved: 2,
          totalUpvotes: 15,
          totalDownvotes: 2,
        },
      },
      {
        name: "Jane Smith",
        email: "jane@example.com",
        password: userPassword,
        role: "user",
        isVerified: true,
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "321 Oak Avenue",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10004",
        },
        stats: {
          issuesReported: 5,
          issuesResolved: 4,
          totalUpvotes: 28,
          totalDownvotes: 1,
        },
      },
      {
        name: "Bob Wilson",
        email: "bob@example.com",
        password: userPassword,
        role: "user",
        isVerified: false,
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "654 Pine Street",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10005",
        },
      },
    ]);

    // Create sample issues
    const sampleIssues = await Issue.create([
      {
        title: "Large Pothole on Main Street",
        description:
          "There is a large pothole on Main Street near the intersection with Oak Avenue. It's causing traffic issues and could damage vehicles.",
        category: "roads",
        subcategory: "pothole",
        severity: "high",
        status: "reported",
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "Main Street & Oak Avenue",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10001",
        },
        reporter: users[0]._id,
        isAnonymous: false,
        images: [
          {
            url: "https://example.com/pothole1.jpg",
            publicId: "sample-pothole-1",
            caption: "Large pothole on Main Street",
          },
        ],
        statusLog: [
          {
            status: "reported",
            updatedBy: users[0]._id,
            timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
          },
        ],
        votes: [
          { user: users[1]._id, vote: "upvote" },
          { user: users[2]._id, vote: "upvote" },
        ],
        aiAnalysis: {
          categoryConfidence: 0.95,
          severityScore: 0.8,
          spamProbability: 0.1,
          contentAnalysis: {
            sentiment: "negative",
            keywords: ["pothole", "traffic", "damage"],
            language: "en",
          },
        },
        tags: ["pothole", "traffic", "maintenance"],
        priority: "high",
      },
      {
        title: "Broken Street Light on Oak Avenue",
        description:
          "Street light number 45 on Oak Avenue has been out for the past week. The area is very dark at night and poses a safety risk.",
        category: "lighting",
        subcategory: "street light",
        severity: "medium",
        status: "in_progress",
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "Oak Avenue",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10002",
        },
        reporter: users[1]._id,
        isAnonymous: false,
        images: [
          {
            url: "https://example.com/streetlight1.jpg",
            publicId: "sample-streetlight-1",
            caption: "Broken street light on Oak Avenue",
          },
        ],
        statusLog: [
          {
            status: "reported",
            updatedBy: users[1]._id,
            timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
          },
          {
            status: "in_progress",
            updatedBy: moderatorUser._id,
            comment: "Work order has been issued to the electrical department",
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          },
        ],
        votes: [
          { user: users[0]._id, vote: "upvote" },
          { user: users[2]._id, vote: "upvote" },
        ],
        assignedTo: moderatorUser._id,
        aiAnalysis: {
          categoryConfidence: 0.98,
          severityScore: 0.6,
          spamProbability: 0.05,
          contentAnalysis: {
            sentiment: "concerned",
            keywords: ["street light", "dark", "safety"],
            language: "en",
          },
        },
        tags: ["lighting", "safety", "electrical"],
        priority: "normal",
      },
      {
        title: "Water Leak on Pine Street",
        description:
          "There is a water leak coming from a broken pipe on Pine Street. Water is pooling on the sidewalk and could cause slippery conditions.",
        category: "water_supply",
        subcategory: "pipe leak",
        severity: "high",
        status: "resolved",
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "Pine Street",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10003",
        },
        reporter: users[0]._id,
        isAnonymous: false,
        images: [
          {
            url: "https://example.com/waterleak1.jpg",
            publicId: "sample-waterleak-1",
            caption: "Water leak on Pine Street",
          },
        ],
        statusLog: [
          {
            status: "reported",
            updatedBy: users[0]._id,
            timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
          },
          {
            status: "in_progress",
            updatedBy: moderatorUser._id,
            comment: "Water department has been notified",
            timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
          },
          {
            status: "resolved",
            updatedBy: adminUser._id,
            comment: "Pipe has been repaired and leak is fixed",
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
          },
        ],
        votes: [
          { user: users[1]._id, vote: "upvote" },
          { user: users[2]._id, vote: "upvote" },
        ],
        actualResolutionTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        aiAnalysis: {
          categoryConfidence: 0.92,
          severityScore: 0.85,
          spamProbability: 0.08,
          contentAnalysis: {
            sentiment: "concerned",
            keywords: ["water leak", "pipe", "slippery"],
            language: "en",
          },
        },
        tags: ["water", "leak", "safety"],
        priority: "high",
      },
      {
        title: "Overflowing Garbage Bin",
        description:
          "The garbage bin on the corner of Main and Pine is overflowing. Trash is scattered around and attracting pests.",
        category: "cleanliness",
        subcategory: "garbage",
        severity: "medium",
        status: "reported",
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "Main Street & Pine Street",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10004",
        },
        reporter: users[2]._id,
        isAnonymous: true,
        images: [
          {
            url: "https://example.com/garbage1.jpg",
            publicId: "sample-garbage-1",
            caption: "Overflowing garbage bin",
          },
        ],
        statusLog: [
          {
            status: "reported",
            updatedBy: users[2]._id,
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
          },
        ],
        votes: [
          { user: users[0]._id, vote: "upvote" },
          { user: users[1]._id, vote: "upvote" },
        ],
        aiAnalysis: {
          categoryConfidence: 0.88,
          severityScore: 0.5,
          spamProbability: 0.15,
          contentAnalysis: {
            sentiment: "frustrated",
            keywords: ["garbage", "overflow", "pests"],
            language: "en",
          },
        },
        tags: ["garbage", "cleanliness", "pests"],
        priority: "normal",
      },
      {
        title: "Open Manhole Cover",
        description:
          "There is an open manhole cover on Oak Avenue. This is extremely dangerous for pedestrians and vehicles.",
        category: "public_safety",
        subcategory: "manhole",
        severity: "critical",
        status: "in_progress",
        location: {
          type: "Point",
          coordinates: [-74.006, 40.7128],
          address: "Oak Avenue",
          city: "New York",
          state: "NY",
          country: "USA",
          zipCode: "10005",
        },
        reporter: users[1]._id,
        isAnonymous: false,
        images: [
          {
            url: "https://example.com/manhole1.jpg",
            publicId: "sample-manhole-1",
            caption: "Open manhole cover on Oak Avenue",
          },
        ],
        statusLog: [
          {
            status: "reported",
            updatedBy: users[1]._id,
            timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
          },
          {
            status: "in_progress",
            updatedBy: adminUser._id,
            comment: "Emergency response team dispatched",
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          },
        ],
        votes: [
          { user: users[0]._id, vote: "upvote" },
          { user: users[2]._id, vote: "upvote" },
        ],
        assignedTo: adminUser._id,
        isUrgent: true,
        requiresImmediateAttention: true,
        aiAnalysis: {
          categoryConfidence: 0.99,
          severityScore: 0.95,
          spamProbability: 0.02,
          contentAnalysis: {
            sentiment: "urgent",
            keywords: ["manhole", "dangerous", "safety"],
            language: "en",
          },
        },
        tags: ["safety", "emergency", "infrastructure"],
        priority: "urgent",
      },
    ]);

    logger.info("Database seeded successfully!");
    logger.info(
      `Created ${users.length + 2} users (including admin and moderator)`
    );
    logger.info(`Created ${sampleIssues.length} sample issues`);

    // Disconnect from database
    await mongoose.disconnect();
    logger.info("Disconnected from database");
  } catch (error) {
    logger.error("Error seeding database:", error);
    process.exit(1);
  }
};

// Run the seed function
seedData();
