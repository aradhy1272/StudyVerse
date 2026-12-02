import express from 'express';
import {
  getResources,
  getResourceById,
  getClassResources,
  createResource,
  deleteResource,
  downloadResource,
} from '../controllers/resourceController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Middleware wrapper for Multer to catch file size/type errors cleanly
const handleUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File size exceeds the 25MB limit. Please upload a smaller file.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload validation failed.',
      });
    }
    next();
  });
};

router.use(protect);

router.get('/', getResources);
router.get('/class/:classId', getClassResources);
router.post('/', authorizeRoles('teacher', 'admin'), handleUpload, createResource);
router.get('/:id', getResourceById);
router.post('/:id/download', downloadResource);
router.delete('/:id', authorizeRoles('teacher', 'admin'), deleteResource);

export default router;
