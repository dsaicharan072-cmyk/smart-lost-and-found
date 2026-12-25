const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    claimantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ownershipDescription: {
      type: String,
      required: [true, 'Ownership description is required'],
      trim: true,
      minlength: [10, 'Please provide at least 10 characters describing ownership'],
      maxlength: [2000, 'Ownership description cannot exceed 2000 characters'],
    },
    privateProof: {
      type: String,
      trim: true,
      maxlength: [2000, 'Private proof cannot exceed 2000 characters'],
      default: '',
    },
    proofImage: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [1000, 'Admin remarks cannot exceed 1000 characters'],
      default: '',
    },
    handoverConfirmed: {
      type: Boolean,
      default: false,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

claimSchema.index({ itemId: 1, claimantId: 1 });
claimSchema.index({ claimantId: 1, createdAt: -1 });
claimSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Claim', claimSchema);
