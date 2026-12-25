const Claim = require('../models/Claim');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const { saveUploadedImage } = require('../middleware/upload');
const { createNotification } = require('../services/notificationService');

exports.submitClaim = async (req, res, next) => {
  try {
    const { itemId, ownershipDescription, privateProof } = req.body;

    const item = await Item.findById(itemId);
    if (!item || item.status === 'removed') {
      return next(new AppError('Item report not found.', 404));
    }

    if (item.status === 'returned') {
      return next(new AppError('This item has already been returned to its owner.', 400));
    }

    if (String(item.reportedBy) === String(req.user._id)) {
      return next(new AppError('You cannot submit a claim on your own report.', 400));
    }

    const existingClaim = await Claim.findOne({
      itemId,
      claimantId: req.user._id,
      status: { $in: ['pending', 'under_review'] },
    });
    if (existingClaim) {
      return next(new AppError('You already have an active claim for this item.', 409));
    }

    let proofImageUrl = '';
    if (req.file) {
      proofImageUrl = await saveUploadedImage(req.file, 'lost-and-found/claims');
    }

    const claim = await Claim.create({
      itemId,
      claimantId: req.user._id,
      ownershipDescription: ownershipDescription.trim(),
      privateProof: privateProof ? privateProof.trim() : '',
      proofImage: proofImageUrl,
      status: 'pending',
    });

    await createNotification({
      recipientId: item.reportedBy,
      title: 'New Ownership Claim Submitted',
      message: `${req.user.name} submitted a claim for "${item.title}". An administrator will review the verification details.`,
      type: 'claim_submitted',
      relatedItemId: item._id,
      relatedClaimId: claim._id,
    });

    res.status(201).json({
      success: true,
      message: 'Claim submitted successfully. Campus administration will review your proof.',
      claim,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyClaims = async (req, res, next) => {
  try {
    const submittedClaims = await Claim.find({ claimantId: req.user._id })
      .populate('itemId', 'title category reportType locationName status image dateOfIncident')
      .sort({ createdAt: -1 });

    // Also fetch claims made against items reported by this user (without privateProof)
    const userItems = await Item.find({ reportedBy: req.user._id }).select('_id');
    const userItemIds = userItems.map((i) => i._id);

    const claimsOnMyItems = await Claim.find({ itemId: { $in: userItemIds } })
      .select('-privateProof -proofImage')
      .populate('itemId', 'title category reportType locationName status')
      .populate('claimantId', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      submittedClaims,
      claimsOnMyItems,
    });
  } catch (err) {
    next(err);
  }
};

exports.getClaimById = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('itemId', 'title category reportType locationName status reportedBy image')
      .populate('claimantId', 'name email phone')
      .populate('reviewedBy', 'name');

    if (!claim) {
      return next(new AppError('Claim not found.', 404));
    }

    const isClaimant = String(claim.claimantId._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    const isReporter =
      claim.itemId && String(claim.itemId.reportedBy) === String(req.user._id);

    if (!isClaimant && !isAdmin && !isReporter) {
      return next(new AppError('You are not authorized to view this claim.', 403));
    }

    const safeClaim = claim.toObject();
    if (!isClaimant && !isAdmin) {
      delete safeClaim.privateProof;
      delete safeClaim.proofImage;
      if (safeClaim.claimantId) {
        safeClaim.claimantId = { _id: safeClaim.claimantId._id, name: safeClaim.claimantId.name };
      }
    }

    res.json({
      success: true,
      claim: safeClaim,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateClaimStatus = async (req, res, next) => {
  try {
    const { status, adminRemarks, handoverConfirmed } = req.body;
    const validStatuses = ['pending', 'under_review', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return next(new AppError('Invalid claim status.', 400));
    }

    const claim = await Claim.findById(req.params.id).populate('itemId');
    if (!claim) {
      return next(new AppError('Claim not found.', 404));
    }

    claim.status = status;
    if (adminRemarks !== undefined) claim.adminRemarks = adminRemarks.trim();
    if (handoverConfirmed !== undefined) claim.handoverConfirmed = Boolean(handoverConfirmed);
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    await claim.save();

    const item = claim.itemId;
    if (item) {
      if (status === 'approved') {
        item.status = claim.handoverConfirmed ? 'returned' : 'claimed';
        await item.save();

        // Reject other pending claims on the same item when approved
        await Claim.updateMany(
          {
            itemId: item._id,
            _id: { $ne: claim._id },
            status: { $in: ['pending', 'under_review'] },
          },
          {
            $set: {
              status: 'rejected',
              adminRemarks: 'Another ownership claim for this item was verified and approved.',
              reviewedBy: req.user._id,
              reviewedAt: new Date(),
            },
          }
        );
      } else if (status === 'rejected' && item.status === 'claimed') {
        item.status = 'active';
        await item.save();
      }
    }

    const statusLabelMap = {
      pending: 'Pending',
      under_review: 'Under Review',
      approved: claim.handoverConfirmed ? 'Approved & Handover Confirmed' : 'Approved',
      rejected: 'Rejected',
    };

    const notifTypeMap = {
      approved: 'claim_approved',
      rejected: 'claim_rejected',
      under_review: 'claim_review',
      pending: 'claim_review',
    };

    await createNotification({
      recipientId: claim.claimantId,
      title: `Claim ${statusLabelMap[status]}`,
      message: `Your claim for "${item ? item.title : 'item'}" is now ${statusLabelMap[status]}.${
        claim.adminRemarks ? ` Note: ${claim.adminRemarks}` : ''
      }`,
      type: notifTypeMap[status] || 'system',
      relatedItemId: item ? item._id : null,
      relatedClaimId: claim._id,
    });

    if (item && String(item.reportedBy) !== String(claim.claimantId)) {
      await createNotification({
        recipientId: item.reportedBy,
        title: `Report Claim Update: ${statusLabelMap[status]}`,
        message: `A claim on your report "${item.title}" was marked as ${statusLabelMap[status]}.`,
        type: 'status_change',
        relatedItemId: item._id,
        relatedClaimId: claim._id,
      });
    }

    res.json({
      success: true,
      message: `Claim status updated to ${statusLabelMap[status]}.`,
      claim,
    });
  } catch (err) {
    next(err);
  }
};
