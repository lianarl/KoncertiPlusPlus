import { Router } from 'express';
const router = Router();
import blueprintController from '../controllers/blueprint.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/aiRateLimiter.js';

// GET /api/blueprint/:id
router.get('/:id', blueprintController.getBlueprint);

// POST /api/blueprint
router.post('/', protect, restrictTo('admin'), blueprintController.addBlueprint);

// DELETE api/blueprint/:id
router.delete('/:id', protect, restrictTo('admin'), blueprintController.deleteBlueprint);

// PUT /api/blueprint/:id
router.put('/:id', protect, restrictTo('admin'), blueprintController.updateBlueprint);

// POST /api/blueprint/generate-description
router.post(
  '/generate-description',
  protect,
  restrictTo('admin'),
  aiRateLimiter('description'),
  blueprintController.generateDescription,
);

// POST /api/blueprint/generate-program
router.post(
  '/generate-program',
  protect,
  restrictTo('admin'),
  aiRateLimiter('program'),
  blueprintController.generateProgram,
);

export default router;
