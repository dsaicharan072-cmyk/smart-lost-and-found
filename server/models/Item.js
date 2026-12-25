const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [140, 'Item name cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    reportType: {
      type: String,
      enum: ['lost', 'found'],
      required: [true, 'Report type (lost or found) is required'],
    },
    image: {
      type: String,
      default: '',
    },
    dateOfIncident: {
      type: Date,
      required: [true, 'Date of incident is required'],
    },
    locationName: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    identifyingCharacteristics: {
      type: String,
      trim: true,
      maxlength: [1000, 'Identifying characteristics cannot exceed 1000 characters'],
      default: '',
    },
    contactPreference: {
      type: String,
      enum: ['in_app', 'email', 'phone'],
      default: 'in_app',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'claimed', 'returned', 'archived', 'removed'],
      default: 'active',
    },
    visibility: {
      type: String,
      enum: ['public', 'restricted', 'hidden'],
      default: 'public',
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.index({ title: 'text', description: 'text', locationName: 'text' });
itemSchema.index({ reportType: 1, status: 1, category: 1, createdAt: -1 });
itemSchema.index({ reportedBy: 1, createdAt: -1 });

module.exports = mongoose.model('Item', itemSchema);
