const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const { findMatchesForItem } = require('../services/matchingService');
const { sanitizeItemForViewer } = require('../utils/sanitize');

exports.getMatches = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.itemId);
    if (!item || item.status === 'removed') {
      return next(new AppError('Item report not found.', 404));
    }

    const minScore = Number(req.query.minScore) || 25;
    const limit = Math.min(25, Number(req.query.limit) || 10);

    const { weights, matches } = await findMatchesForItem(item, { minScore, limit });

    res.json({
      success: true,
      method: 'rule-based',
      weights,
      sourceItemId: item._id,
      matches: matches.map((m) => ({
        score: m.score,
        breakdown: m.breakdown,
        reasons: m.reasons,
        item: sanitizeItemForViewer(m.item, req.user),
      })),
    });
  } catch (err) {
    next(err);
  }
};
