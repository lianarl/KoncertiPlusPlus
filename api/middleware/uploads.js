import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BlobServiceClient } from '@azure/storage-blob';

// Definiraj __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Azure configuration
const USE_AZURE = process.env.USE_AZURE_STORAGE === 'true';
const AZURE_STORAGE_CONNECTION_STRING = process.env.AZURE_STORAGE_CONNECTION_STRING;
const AZURE_CONTAINER_NAME = process.env.AZURE_CONTAINER_NAME || 'concert-images';

/**
 * Upload file to Azure Blob Storage
 * @param {Buffer} fileBuffer - File buffer from multer
 * @param {string} originalName - Original file name
 * @param {string} mimeType - File MIME type
 * @returns {Promise<string>} - Public URL of uploaded blob
 */
async function uploadToAzure(fileBuffer, originalName, mimeType) {
  if (!AZURE_STORAGE_CONNECTION_STRING) {
    throw new Error('Azure Storage connection string not configured');
  }

  const blobServiceClient = BlobServiceClient.fromConnectionString(AZURE_STORAGE_CONNECTION_STRING);
  const containerClient = blobServiceClient.getContainerClient(AZURE_CONTAINER_NAME);

  await containerClient.createIfNotExists({
    access: 'blob',
  });
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9.]/g, '_');
  const blobName = `concert-${uniqueSuffix}-${sanitizedName}`;

  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  await blockBlobClient.upload(fileBuffer, fileBuffer.length, {
    blobHTTPHeaders: {
      blobContentType: mimeType,
    },
  });

  return blockBlobClient.url;
}

const memoryStorage = multer.memoryStorage();

const createStorage = (folder) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(__dirname, '..', '..', 'uploads', folder);
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`;
      cb(null, uniqueName);
    },
  });
};

// File filter (samo slike)
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Samo slike so dovoljene!'));
  }
};

// Upload middleware za vsak tip
const uploadArtist = multer({
  storage: createStorage('artists'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter,
});

const uploadConcert = multer({
  storage: USE_AZURE ? memoryStorage : createStorage('concerts'),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: fileFilter,
});

const uploadUser = multer({
  storage: createStorage('users'),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: fileFilter,
});

// Helper za brisanje stare slike
const deleteOldImage = (imagePath) => {
  if (imagePath && imagePath.startsWith('/uploads/')) {
    const fullPath = path.join(__dirname, '..', '..', imagePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log('🗑️ Old image deleted:', fullPath);
    }
  }
};

// Concert image upload functions from upload.js
export const uploadConcertImage = (fieldName = 'image') => {
  return async (req, res, next) => {
    const uploadHandler = uploadConcert.single(fieldName);

    uploadHandler(req, res, async (err) => {
      if (err) {
        console.error('Upload error:', err);
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload failed',
        });
      }

      if (!req.file) {
        return next();
      }

      try {
        if (USE_AZURE) {
          const azureUrl = await uploadToAzure(
            req.file.buffer,
            req.file.originalname,
            req.file.mimetype,
          );
          req.uploadedImageUrl = azureUrl;
          console.log('Image uploaded to Azure:', azureUrl);
        } else {
          req.uploadedImageUrl = `/uploads/concerts/${req.file.filename}`;
          console.log('Image saved locally:', req.uploadedImageUrl);
        }

        next();
      } catch (error) {
        console.error('Error processing upload:', error);
        return res.status(500).json({
          success: false,
          message: 'Error processing uploaded file',
          error: error.message,
        });
      }
    });
  };
};

export const uploadMultipleConcertImages = (fieldName = 'images', maxCount = 5) => {
  return async (req, res, next) => {
    const uploadHandler = uploadConcert.array(fieldName, maxCount);

    uploadHandler(req, res, async (err) => {
      if (err) {
        console.error('Upload error:', err);
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload failed',
        });
      }

      if (!req.files || req.files.length === 0) {
        return next();
      }

      try {
        const uploadedUrls = [];

        if (USE_AZURE) {
          for (const file of req.files) {
            const azureUrl = await uploadToAzure(file.buffer, file.originalname, file.mimetype);
            uploadedUrls.push(azureUrl);
          }
          console.log(`${uploadedUrls.length} images uploaded to Azure`);
        } else {
          for (const file of req.files) {
            uploadedUrls.push(`/uploads/concerts/${file.filename}`);
          }
          console.log(`${uploadedUrls.length} images saved locally`);
        }

        req.uploadedImageUrls = uploadedUrls;
        next();
      } catch (error) {
        console.error('Error processing uploads:', error);
        return res.status(500).json({
          success: false,
          message: 'Error processing uploaded files',
          error: error.message,
        });
      }
    });
  };
};

export { uploadArtist, uploadConcert, uploadUser, deleteOldImage };
