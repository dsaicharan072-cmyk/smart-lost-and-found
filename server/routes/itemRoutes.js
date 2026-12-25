const express = require('express');
const { body } = require('express-validator');
const itemController = require('../controllers/itemController');
const { protect, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.get('/stats', itemController.getPublicStats);
router.get('/categories', itemController.getCategories);
router.get('/dashboard/me', protect, itemController.getUserDashboard);

router.get('/', optionalAuth, itemController.getItems);
router.get('/:id', optionalAuth, itemController.getItemById);

router.post(
  '/',
  protect,
  upload.single('image'),
  [
    body('title').trim().isLength({ min: 2, max: 140 }).withMessage('Item name must be 2-140 characters.'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be at least 10 characters.'),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('reportType').isIn(['lost', 'found']).withMessage('Report type must be lost or found.'),
    body('dateOfIncident').isISO8601().withMessage('Please provide a valid date.'),
    body('locationName').trim().isLength({ min: 2, max: 160 }).withMessage('Location is required.'),
    body('contactPreference').optional().isIn(['in_app', 'email', 'phone']),
    validateRequest,
  ],
  itemController.createItem
);

router.put(
  '/:id',
  protect,
  upload.single('image'),
  [
    body('title').optional().trim().isLength({ min: 2, max: 140 }),
    body('description').optional().trim().isLength({ min: 10, max: 2000 }),
    body('status').optional().isIn(['active', 'claimed', 'returned', 'archived']),
    validateRequest,
  ],
  itemController.updateItem
);

router.delete('/:id', protect, itemController.deleteItem);

module.exports = router;
