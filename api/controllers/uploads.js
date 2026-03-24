import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import User from '../models/users.js';
import Concert from '../models/concerts.js';
import Artist from '../models/artists.js';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deleteOldImage = (imagePath) => {
  if (!imagePath) return;

  console.log('🗑️ Attempting to delete:', imagePath);

  // Skip default images
  if (imagePath.includes('default-')) {
    console.log('⚠️ Skipping default image');
    return;
  }

  try {
    // http://127.0.0.1:3000/uploads/users/1765020065149-IMG_0265.PNG
    //   → uploads/users/1765020065149-IMG_0265.PNG
    const match = imagePath.match(/\/uploads\/(.+)/);

    if (!match) {
      console.log('⚠️ Could not extract path from:', imagePath);
      return;
    }

    const relativePath = match[0]; // /uploads/users/1765020065149-IMG_0265.PNG
    const fullPath = path.join(__dirname, '..', '..', relativePath.substring(1));

    console.log('📁 Deleting file at:', fullPath);

    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log('✅ File deleted successfully');
    } else {
      console.log('⚠️ File not found on disk');
    }
  } catch (error) {
    console.error('❌ Error deleting file:', error.message);
  }
};

/**
 * @openapi
 * /uploads/artists/{artistId}:
 *  post:
 *   summary: Upload artist image
 *   description: Uploads and updates the image for a specific artist.
 *   tags:
 *    - Uploads
 *   parameters:
 *    - in: path
 *      name: artistId
 *      required: true
 *      schema:
 *       type: string
 *      description: The ID of the artist to upload the image for.
 *   requestBody:
 *    required: true
 *    content:
 *     multipart/form-data:
 *      schema:
 *       type: object
 *       properties:
 *        image:
 *         type: string
 *         format: binary
 *         description: The image file to upload.
 *   responses:
 *    '200':
 *     description: Artist image uploaded successfully.
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Slika uspešno naložena."
 *         data:
 *          type: object
 *          properties:
 *           image:
 *            type: string
 *            example: "/uploads/artists/your-image-file.jpg"
 *    '400':
 *     description: Bad Request - image file not provided.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Slika ni bila naložena."
 *    '404':
 *     description: Artist not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Artist ne obstaja."
 *    '500':
 *     description: Internal Server Error - upload failed.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Error message describing the issue."
 */

// Upload artist image
const uploadArtistImage = async (req, res) => {
  try {
    const { artistId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Slika ni bila naložena.' });
    }

    const artist = await Artist.findById(artistId);
    if (!artist) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Artist ne obstaja.' });
    }

    // Izbriši staro sliko
    deleteOldImage(artist.image);

    // Posodobi pot v bazi
    artist.image = `/uploads/artists/${req.file.filename}`;
    await artist.save();

    return res.status(200).json({
      success: true,
      message: 'Slika uspešno naložena.',
      data: { image: artist.image },
    });
  } catch (error) {
    console.error('❌ Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @openapi
 * /uploads/concerts/{concertId}:
 *  post:
 *   summary: Upload concert image
 *   description: Uploads and updates the image for a specific concert.
 *   tags:
 *    - Uploads
 *   parameters:
 *    - in: path
 *      name: concertId
 *      required: true
 *      schema:
 *       type: string
 *      description: The ID of the concert to upload the image for.
 *   requestBody:
 *    required: true
 *    content:
 *     multipart/form-data:
 *      schema:
 *       type: object
 *       properties:
 *        image:
 *         type: string
 *         format: binary
 *         description: The image file to upload.
 *   responses:
 *    '200':
 *     description: Concert image uploaded successfully.
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Slika uspešno naložena."
 *         data:
 *          type: object
 *          properties:
 *           image:
 *            type: string
 *            example: "/uploads/concerts/your-image-file.jpg"
 *    '400':
 *     description: Bad Request - image file not provided.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Slika ni bila naložena."
 *    '404':
 *     description: Concert not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Concert ne obstaja."
 *    '500':
 *     description: Internal Server Error - upload failed.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Error message describing the issue."
 */

// Upload concert image
const uploadConcertImage = async (req, res) => {
  try {
    const { concertId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Slika ni bila naložena.' });
    }

    const concert = await Concert.findById(concertId);
    if (!concert) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Concert ne obstaja.' });
    }

    // Izbriši staro sliko
    if (concert.image && concert.image[0]) {
      deleteOldImage(concert.image[0]);
    }

    // Posodobi pot v bazi (concert.image je array)
    concert.image = [`/uploads/concerts/${req.file.filename}`];
    await concert.save();

    return res.status(200).json({
      success: true,
      message: 'Slika uspešno naložena.',
      data: { image: concert.image[0] },
    });
  } catch (error) {
    console.error('❌ Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @openapi
 * /uploads/users/profile-image:
 *  post:
 *   summary: Upload user profile image
 *   description: Uploads and updates the profile image for the authenticated user.
 *   tags:
 *    - Uploads
 *   requestBody:
 *    required: true
 *    content:
 *     multipart/form-data:
 *      schema:
 *       type: object
 *       properties:
 *        image:
 *         type: string
 *         format: binary
 *         description: The profile image file to upload.
 *   responses:
 *    '200':
 *     description: User profile image uploaded successfully.
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Profilna slika uspešno naložena."
 *         data:
 *          type: object
 *          properties:
 *           profileImage:
 *            type: string
 *            example: "/uploads/users/your-profile-image.jpg"
 *    '400':
 *     description: Bad Request - image file not provided.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Slika ni bila naložena."
 *    '404':
 *     description: User not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Uporabnik ne obstaja."
 *    '500':
 *     description: Internal Server Error - upload failed.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Error message describing the issue."
 */

// Upload user profile image
const uploadUserProfileImage = async (req, res) => {
  console.log('Uploading user profile image:', req.file);
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Slika ni bila naložena.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Uporabnik ne obstaja.' });
    }

    // Izbriši staro sliko (samo če ni default)
    if (
      user.profileImage &&
      user.profileImage !==
        `${process.env.APP_URL || 'http://localhost:3000'}/uploads/users/default-avatar.png`
    ) {
      deleteOldImage(user.profileImage);
    }

    // Posodobi pot v bazi
    const apiUrl = process.env.APP_URL || 'http://localhost:3000';
    user.profileImage = `${apiUrl}/uploads/users/${req.file.filename}`;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profilna slika uspešno naložena.',
      data: { profileImage: user.profileImage },
    });
  } catch (error) {
    console.error('❌ Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export default {
  uploadArtistImage,
  uploadConcertImage,
  uploadUserProfileImage,
};
