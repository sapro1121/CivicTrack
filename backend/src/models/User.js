import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please add a name"],
      trim: true,
      maxlength: [50, "Name cannot be more than 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Please add an email"],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please add a valid email",
      ],
    },
    phone: {
      type: String,
      match: [/^\+?[\d\s-()]+$/, "Please add a valid phone number"],
    },
    password: {
      type: String,
      required: [true, "Please add a password"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    avatar: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["user", "admin", "moderator"],
      default: "user",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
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
    },
    preferences: {
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        push: { type: Boolean, default: true },
      },
      searchRadius: { type: Number, default: 3, min: 1, max: 10 },
      language: { type: String, default: "en" },
      theme: { type: String, enum: ["light", "dark", "auto"], default: "auto" },
    },
    stats: {
      issuesReported: { type: Number, default: 0 },
      issuesResolved: { type: Number, default: 0 },
      totalUpvotes: { type: Number, default: 0 },
      totalDownvotes: { type: Number, default: 0 },
      lastActive: { type: Date, default: Date.now },
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    banReason: String,
    banExpiresAt: Date,
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    emailVerificationToken: String,
    emailVerificationExpire: Date,
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return this.name;
});

// Virtual for user status
userSchema.virtual("status").get(function () {
  if (this.isBanned) {
    if (this.banExpiresAt && this.banExpiresAt > new Date()) {
      return "temporarily_banned";
    }
    return "permanently_banned";
  }
  return "active";
});

// Index for geospatial queries
userSchema.index({ "location.coordinates": "2dsphere" });

// Index for email queries
userSchema.index({ email: 1 });

// Index for role-based queries
userSchema.index({ role: 1 });

// Encrypt password using bcrypt
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    next();
  }

  const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign(
    {
      id: this._id,
      role: this.role,
      isVerified: this.isVerified,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || "30d",
    }
  );
};

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Check if user is locked
userSchema.methods.isLocked = function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Increment login attempts
userSchema.methods.incLoginAttempts = function () {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };

  // Lock account after 5 failed attempts
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }

  return this.updateOne(updates);
};

// Reset login attempts
userSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
  });
};

// Calculate distance between two points
userSchema.methods.calculateDistance = function (otherLocation) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = this.toRadians(
    otherLocation.coordinates[0] - this.location.coordinates[0]
  );
  const dLon = this.toRadians(
    otherLocation.coordinates[1] - this.location.coordinates[1]
  );

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.toRadians(this.location.coordinates[0])) *
      Math.cos(this.toRadians(otherLocation.coordinates[0])) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

userSchema.methods.toRadians = function (degrees) {
  return degrees * (Math.PI / 180);
};

export default mongoose.model("User", userSchema);
