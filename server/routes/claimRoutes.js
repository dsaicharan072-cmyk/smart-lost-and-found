const express = require('express');
const { body } = require('express-validator');
const claimController = require('../controllers/claimController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/my', claimController.getMyClaims);
router.get('/:id', claimController.getClaimById);

router.post(
  '/',
  upload.single('proofImage'),
  [
    body('itemId').isMongoId().withMessage('Valid itemId is required.'),
    body('ownershipDescription')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Please provide at least 10 characters describing ownership.'),
    body('privateProof').optional().trim().isLength({ max: 2000 }),
    validateRequest,
  ],
  claimController.submitClaim
);

router.patch(
  '/:id/status',
  authorize('admin'),
  [
    body('status')
      .isIn(['pending', 'under_review', 'approved', 'rejected'])
      .withMessage('Status must be pending, under_review, approved, or rejected.'),
    body('adminRemarks').optional().trim().isLength({ max: 1000 }),
    validateRequest,
  ],
  claimController.updateClaimStatus
);

module.exports = router;
