const Item = require('../models/Item');
const Claim = require('../models/Claim');
const User = require('../models/User');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const { saveUploadedImage } = require('../middleware/upload');
const { sanitizeItemForViewer } = require('../utils/sanitize');
const { findMatchesForItem } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');

exports.createItem = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      reportType,
      dateOfIncident,
      locationName,
      latitude,
      longitude,
      identifyingCharacteristics,
      contactPreference,
    } = req.body;

    let imageUrl = '';
    if (req.file) {
      imageUrl = await saveUploadedImage(req.file, 'lost-and-found/items');
    }

    const item = await Item.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      reportType,
      image: imageUrl,
      dateOfIncident: new Date(dateOfIncident),
      locationName: locationName.trim(),
      latitude: latitude !== undefined && latitude !== '' ? Number(latitude) : null,
      longitude: longitude !== undefined && longitude !== '' ? Number(longitude) : null,
      identifyingCharacteristics: identifyingCharacteristics
        ? identifyingCharacteristics.trim()
        : '',
      contactPreference: contactPreference || 'in_app',
      reportedBy: req.user._id,
      status: 'active',
      visibility: 'public',
    });

    await item.populate('reportedBy', 'name email phone profileImage');

    // Run rule-based matching in the background of the request to notify strong matches (>= 55%)
    const { matches } = await findMatchesForItem(item, { minScore: 55, limit: 5 });
    for (const match of matches) {
      const otherUserId = match.item.reportedBy?._id || match.item.reportedBy;
      if (String(otherUserId) !== String(req.user._id)) {
        await createNotification({
          recipientId: otherUserId,
          title: `Potential Match Discovered (${match.score}%)`,
          message: `A newly reported ${item.reportType} item "${item.title}" at ${item.locationName} may match your "${match.item.title}" report.`,
          type: 'match',
          relatedItemId: item._id,
        });
      }
    }

    if (matches.length > 0) {
      await createNotification({
        recipientId: req.user._id,
        title: `${matches.length} Potential Match${matches.length > 1 ? 'es' : ''} Found`,
        message: `Our rule-based matcher found ${matches.length} existing report(s) similar to "${item.title}".`,
        type: 'match',
        relatedItemId: item._id,
      });
    }

    res.status(201).json({
      success: true,
      message: `${reportType === 'lost' ? 'Lost' : 'Found'} item reported successfully.`,
      item: sanitizeItemForViewer(item, req.user),
      suggestedMatchesCount: matches.length,
    });
  } catch (err) {
    next(err);
  }
};

exports.getItems = async (req, res, next) => {
  try {
    const {
      q,
      category,
      location,
      reportType,
      status,
      dateFrom,
      dateTo,
      sort = 'newest',
      page = 1,
      limit = 9,
      mine,
    } = req.query;

    const filter = { visibility: 'public' };

    if (mine === 'true' && req.user) {
      filter.reportedBy = req.user._id;
      delete filter.visibility;
    } else if (!status) {
      filter.status = { $in: ['active', 'claimed', 'returned'] };
    }

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (reportType && ['lost', 'found'].includes(reportType)) {
      filter.reportType = reportType;
    }
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (location) {
      filter.locationName = { $regex: location.trim(), $options: 'i' };
    }
    if (dateFrom || dateTo) {
      filter.dateOfIncident = {};
      if (dateFrom) filter.dateOfIncident.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.dateOfIncident.$lte = end;
      }
    }
    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: 'i' };
      filter.$or = [{ title: regex }, { description: regex }, { locationName: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const sortObj =
      sort === 'oldest'
        ? { createdAt: 1 }
        : sort === 'incident_desc'
          ? { dateOfIncident: -1 }
          : { createdAt: -1 };

    const [items, total] = await Promise.all([
      Item.find(filter)
        .populate('reportedBy', 'name email phone profileImage')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Item.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items: items.map((doc) => sanitizeItemForViewer(doc, req.user)),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      'reportedBy',
      'name email phone profileImage'
    );

    if (!item || item.status === 'removed') {
      return next(new AppError('Item report not found.', 404));
    }

    res.json({
      success: true,
      item: sanitizeItemForViewer(item, req.user),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status === 'removed') {
      return next(new AppError('Item report not found.', 404));
    }

    const isOwner = String(item.reportedBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return next(new AppError('You are not authorized to modify this report.', 403));
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'dateOfIncident',
      'locationName',
      'latitude',
      'longitude',
      'identifyingCharacteristics',
      'contactPreference',
      'status',
    ];

    const previousStatus = item.status;
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'dateOfIncident') {
          item[field] = new Date(req.body[field]);
        } else if (field === 'latitude' || field === 'longitude') {
          item[field] = req.body[field] === '' || req.body[field] === null ? null : Number(req.body[field]);
        } else {
          item[field] = req.body[field];
        }
      }
    }

    if (req.file) {
      item.image = await saveUploadedImage(req.file, 'lost-and-found/items');
    }

    await item.save();
    await item.populate('reportedBy', 'name email phone profileImage');

    if (previousStatus !== item.status) {
      await createNotification({
        recipientId: item.reportedBy._id,
        title: 'Report Status Updated',
        message: `Your report "${item.title}" status changed from ${previousStatus} to ${item.status}.`,
        type: 'status_change',
        relatedItemId: item._id,
      });
    }

    res.json({
      success: true,
      message: 'Item report updated successfully.',
      item: sanitizeItemForViewer(item, req.user),
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || item.status === 'removed') {
      return next(new AppError('Item report not found.', 404));
    }

    const isOwner = String(item.reportedBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return next(new AppError('You are not authorized to delete this report.', 403));
    }

    await Item.findByIdAndDelete(item._id);

    res.json({
      success: true,
      message: 'Item report deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getPublicStats = async (req, res, next) => {
  try {
    const [totalLost, totalFound, returnedItems, activeUsers] = await Promise.all([
      Item.countDocuments({ reportType: 'lost', status: { $ne: 'removed' } }),
      Item.countDocuments({ reportType: 'found', status: { $ne: 'removed' } }),
      Item.countDocuments({ status: 'returned' }),
      User.countDocuments({ isActive: true }),
    ]);

    res.json({
      success: true,
      stats: {
        totalReports: totalLost + totalFound,
        totalLost,
        totalFound,
        returnedItems,
        activeUsers,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({
      success: true,
      categories,
    });
  } catch (err) {
    next(err);
  }
};

exports.getUserDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [totalReports, activeLost, foundReports, pendingClaims, recentReports] =
      await Promise.all([
        Item.countDocuments({ reportedBy: userId, status: { $ne: 'removed' } }),
        Item.countDocuments({ reportedBy: userId, reportType: 'lost', status: 'active' }),
        Item.countDocuments({ reportedBy: userId, reportType: 'found', status: { $ne: 'removed' } }),
        Claim.countDocuments({ claimantId: userId, status: { $in: ['pending', 'under_review'] } }),
        Item.find({ reportedBy: userId, status: { $ne: 'removed' } })
          .sort({ updatedAt: -1 })
          .limit(5),
      ]);

    res.json({
      success: true,
      dashboard: {
        totalReports,
        activeLost,
        foundReports,
        pendingClaims,
        recentReports: recentReports.map((doc) => sanitizeItemForViewer(doc, req.user)),
      },
    });
  } catch (err) {
    next(err);
  }
};
