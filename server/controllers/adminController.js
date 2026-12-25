const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalLost,
      totalFound,
      activeReports,
      pendingClaims,
      returnedItems,
      recentItems,
      recentClaims,
    ] = await Promise.all([
      User.countDocuments({}),
      Item.countDocuments({ reportType: 'lost', status: { $ne: 'removed' } }),
      Item.countDocuments({ reportType: 'found', status: { $ne: 'removed' } }),
      Item.countDocuments({ status: 'active' }),
      Claim.countDocuments({ status: { $in: ['pending', 'under_review'] } }),
      Item.countDocuments({ status: 'returned' }),
      Item.find({ status: { $ne: 'removed' } })
        .populate('reportedBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
      Claim.find({})
        .populate('itemId', 'title reportType')
        .populate('claimantId', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalLost,
        totalFound,
        activeReports,
        pendingClaims,
        returnedItems,
      },
      recentActivity: {
        recentItems,
        recentClaims,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: 'i' };
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      users,
      pagination: { total, page: pageNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return next(new AppError('User not found.', 404));
    }
    if (String(user._id) === String(req.user._id)) {
      return next(new AppError('You cannot deactivate your own admin account.', 400));
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
      user,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminItems = async (req, res, next) => {
  try {
    const { status, reportType, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (reportType && reportType !== 'all') filter.reportType = reportType;
    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: 'i' };
      filter.$or = [{ title: regex }, { locationName: regex }, { category: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [items, total] = await Promise.all([
      Item.find(filter)
        .populate('reportedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Item.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items,
      pagination: { total, page: pageNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.moderateItem = async (req, res, next) => {
  try {
    const { status, visibility } = req.body;
    const item = await Item.findById(req.params.id);
    if (!item) {
      return next(new AppError('Item report not found.', 404));
    }

    if (status) item.status = status;
    if (visibility) item.visibility = visibility;
    await item.save();

    res.json({
      success: true,
      message: 'Item report updated by administrator.',
      item,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminClaims = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('itemId', 'title category reportType locationName status image identifyingCharacteristics')
        .populate('claimantId', 'name email phone')
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Claim.countDocuments(filter),
    ]);

    res.json({
      success: true,
      claims,
      pagination: { total, page: pageNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return next(new AppError('Category name is required.', 400));
    }
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description ? description.trim() : '',
    });

    res.status(201).json({
      success: true,
      message: 'Category created.',
      category,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return next(new AppError('Category not found.', 404));
    }

    res.json({
      success: true,
      message: 'Category deleted.',
    });
  } catch (err) {
    next(err);
  }
};
