import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import sharp from "sharp";
import cloudinary from "cloudinary";
import { logger } from "./logger.js";

// Configure Cloudinary
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure local storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(
      file.originalname
    )}`;
    cb(null, uniqueName);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = process.env.ALLOWED_IMAGE_TYPES?.split(",") || [
    "jpg",
    "jpeg",
    "png",
    "webp",
  ];
  const fileExtension = path
    .extname(file.originalname)
    .toLowerCase()
    .substring(1);

  if (allowedTypes.includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(
      new Error(`Invalid file type. Allowed types: ${allowedTypes.join(", ")}`),
      false
    );
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
    files: 35, // Maximum 35 files
  },
});

// Process and upload images to Cloudinary
const processAndUploadImage = async (file) => {
  try {
    // Process image with Sharp
    const processedImageBuffer = await sharp(file.path)
      .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Upload to Cloudinary
    const result = await cloudinary.v2.uploader.upload(
      `data:image/jpeg;base64,${processedImageBuffer.toString("base64")}`,
      {
        folder: "civic-issues",
        resource_type: "image",
        transformation: [
          { width: 1200, height: 1200, crop: "limit" },
          { quality: "auto:good" },
        ],
      }
    );

    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      size: result.bytes,
    };
  } catch (error) {
    logger.error("Image processing/upload failed:", error);
    throw new Error("Failed to process and upload image");
  }
};

// Upload images middleware
const uploadImages = upload.array("images", 35);

// Upload single image middleware
const uploadSingleImage = upload.single("image");

// Delete image from Cloudinary
const deleteImage = async (publicId) => {
  try {
    if (publicId) {
      await cloudinary.v2.uploader.destroy(publicId);
      logger.info(`Image deleted from Cloudinary: ${publicId}`);
    }
  } catch (error) {
    logger.error("Failed to delete image from Cloudinary:", error);
  }
};

// Delete multiple images
const deleteImages = async (publicIds) => {
  try {
    if (publicIds && publicIds.length > 0) {
      const deletePromises = publicIds.map((publicId) =>
        cloudinary.v2.uploader.destroy(publicId)
      );
      await Promise.all(deletePromises);
      logger.info(`Deleted ${publicIds.length} images from Cloudinary`);
    }
  } catch (error) {
    logger.error("Failed to delete images from Cloudinary:", error);
  }
};

// Generate thumbnail
const generateThumbnail = async (imageUrl, width = 300, height = 300) => {
  try {
    const result = await cloudinary.v2.url(imageUrl, {
      transformation: [
        { width, height, crop: "fill" },
        { quality: "auto:good" },
      ],
    });
    return result;
  } catch (error) {
    logger.error("Failed to generate thumbnail:", error);
    return imageUrl;
  }
};

// Validate image dimensions
const validateImageDimensions = async (file) => {
  try {
    const metadata = await sharp(file.path).metadata();
    const minWidth = 200;
    const minHeight = 200;
    const maxWidth = 4000;
    const maxHeight = 4000;

    if (metadata.width < minWidth || metadata.height < minHeight) {
      throw new Error(
        `Image dimensions too small. Minimum: ${minWidth}x${minHeight}`
      );
    }

    if (metadata.width > maxWidth || metadata.height > maxHeight) {
      throw new Error(
        `Image dimensions too large. Maximum: ${maxWidth}x${maxHeight}`
      );
    }

    return true;
  } catch (error) {
    logger.error("Image validation failed:", error);
    throw error;
  }
};

// Middleware to handle upload errors
const handleUploadErrors = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File too large. Maximum size is 10MB",
      });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files. Maximum is 35 files",
      });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: "Unexpected file field",
      });
    }
  }

  if (error.message.includes("Invalid file type")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  next(error);
};

export {
  uploadImages,
  uploadSingleImage,
  processAndUploadImage,
  deleteImage,
  deleteImages,
  generateThumbnail,
  validateImageDimensions,
  handleUploadErrors,
};
