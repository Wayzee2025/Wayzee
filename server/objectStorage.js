const { Storage } = require('@google-cloud/storage');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

// Simple in-memory storage for development
class SimpleObjectStorage {
  constructor() {
    this.storage = new Map();
  }

  async uploadImage(file, userId) {
    try {
      const fileId = uuidv4();
      const fileName = `playlist-${userId}-${fileId}.${file.originalname.split('.').pop()}`;
      
      // Store file data in memory for development
      this.storage.set(fileName, {
        buffer: file.buffer,
        mimetype: file.mimetype,
        originalname: file.originalname,
        size: file.size,
        uploadedAt: new Date()
      });

      return {
        success: true,
        fileId: fileName,
        url: `/api/uploads/playlist-images/${fileName}`,
        publicUrl: `http://localhost:5000/api/uploads/playlist-images/${fileName}`
      };
    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getImage(fileName) {
    return this.storage.get(fileName);
  }

  async deleteImage(fileName) {
    return this.storage.delete(fileName);
  }

  async listImages(userId) {
    const userImages = [];
    for (const [fileName, fileData] of this.storage) {
      if (fileName.includes(`playlist-${userId}-`)) {
        userImages.push({
          fileName,
          url: `/api/uploads/playlist-images/${fileName}`,
          uploadedAt: fileData.uploadedAt,
          size: fileData.size
        });
      }
    }
    return userImages;
  }
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

module.exports = {
  objectStorage: new SimpleObjectStorage(),
  upload
};