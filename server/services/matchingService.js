const Item = require('../models/Item');

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'is', 'was', 'it', 'this', 'that', 'my', 'near', 'lost',
  'found', 'item', 'color', 'colour', 'very', 'some', 'has', 'have', 'had',
]);

/**
 * Returns configurable rule-based matching weights (sum normalized to 100).
 */
const getMatchWeights = () => {
  const raw = {
    category: Number(process.env.MATCH_WEIGHT_CATEGORY) || 30,
    name: Number(process.env.MATCH_WEIGHT_NAME) || 30,
    description: Number(process.env.MATCH_WEIGHT_DESCRIPTION) || 20,
    location: Number(process.env.MATCH_WEIGHT_LOCATION) || 15,
    date: Number(process.env.MATCH_WEIGHT_DATE) || 5,
  };
  const total = Object.values(raw).reduce((sum, w) => sum + w, 0) || 100;
  return {
    category: (raw.category / total) * 100,
    name: (raw.name / total) * 100,
    description: (raw.description / total) * 100,
    location: (raw.location / total) * 100,
    date: (raw.date / total) * 100,
  };
};

const tokenize = (text = '') => {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
};

const jaccardSimilarity = (tokensA, tokensB) => {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Computes transparent rule-based similarity score between two Item documents.
 */
const scoreItemPair = (sourceItem, candidateItem, weights = getMatchWeights()) => {
  const reasons = [];

  // 1. Category similarity
  let categoryRatio = 0;
  if (
    sourceItem.category &&
    candidateItem.category &&
    sourceItem.category.toLowerCase() === candidateItem.category.toLowerCase()
  ) {
    categoryRatio = 1;
    reasons.push(`Same category (${candidateItem.category})`);
  }

  // 2. Name similarity
  const nameTokensA = tokenize(sourceItem.title);
  const nameTokensB = tokenize(candidateItem.title);
  let nameRatio = jaccardSimilarity(nameTokensA, nameTokensB);
  const lowerA = (sourceItem.title || '').toLowerCase();
  const lowerB = (candidateItem.title || '').toLowerCase();
  if (lowerA && lowerB && (lowerA.includes(lowerB) || lowerB.includes(lowerA))) {
    nameRatio = Math.max(nameRatio, 0.85);
  }
  if (nameRatio >= 0.35) {
    const sharedNames = nameTokensA.filter((t) => nameTokensB.includes(t));
    reasons.push(
      sharedNames.length
        ? `Matching item name keywords: ${[...new Set(sharedNames)].join(', ')}`
        : 'Similar item title'
    );
  }

  // 3. Description keyword similarity
  const descTokensA = tokenize(sourceItem.description);
  const descTokensB = tokenize(candidateItem.description);
  const descRatio = jaccardSimilarity(descTokensA, descTokensB);
  const sharedDesc = [...new Set(descTokensA.filter((t) => descTokensB.includes(t)))];
  if (sharedDesc.length > 0) {
    reasons.push(`Shared description keywords: ${sharedDesc.slice(0, 5).join(', ')}`);
  }

  // 4. Location similarity (text + optional coordinates)
  const locTokensA = tokenize(sourceItem.locationName);
  const locTokensB = tokenize(candidateItem.locationName);
  let locRatio = jaccardSimilarity(locTokensA, locTokensB);
  if (
    typeof sourceItem.latitude === 'number' &&
    typeof sourceItem.longitude === 'number' &&
    typeof candidateItem.latitude === 'number' &&
    typeof candidateItem.longitude === 'number'
  ) {
    const km = haversineKm(
      sourceItem.latitude,
      sourceItem.longitude,
      candidateItem.latitude,
      candidateItem.longitude
    );
    if (km <= 0.3) locRatio = Math.max(locRatio, 1);
    else if (km <= 1) locRatio = Math.max(locRatio, 0.75);
    else if (km <= 3) locRatio = Math.max(locRatio, 0.4);
  }
  if (locRatio >= 0.4) {
    reasons.push(`Nearby or matching location (${candidateItem.locationName})`);
  }

  // 5. Date proximity
  let dateRatio = 0;
  if (sourceItem.dateOfIncident && candidateItem.dateOfIncident) {
    const diffDays = Math.abs(
      (new Date(sourceItem.dateOfIncident) - new Date(candidateItem.dateOfIncident)) /
        (1000 * 60 * 60 * 24)
    );
    if (diffDays <= 1) {
      dateRatio = 1;
      reasons.push('Reported within 24 hours of each other');
    } else if (diffDays <= 7) {
      dateRatio = 0.7;
      reasons.push(`Reported within ${Math.ceil(diffDays)} days`);
    } else if (diffDays <= 21) {
      dateRatio = 0.3;
    }
  }

  const breakdown = {
    category: Math.round(categoryRatio * weights.category * 10) / 10,
    name: Math.round(nameRatio * weights.name * 10) / 10,
    description: Math.round(descRatio * weights.description * 10) / 10,
    location: Math.round(locRatio * weights.location * 10) / 10,
    date: Math.round(dateRatio * weights.date * 10) / 10,
  };

  const score = Math.min(
    100,
    Math.round(
      breakdown.category +
        breakdown.name +
        breakdown.description +
        breakdown.location +
        breakdown.date
    )
  );

  return { score, breakdown, reasons };
};

/**
 * Finds potential opposite-type matches for a given item using rule-based scoring.
 */
const findMatchesForItem = async (sourceItem, { minScore = 25, limit = 10 } = {}) => {
  const oppositeType = sourceItem.reportType === 'lost' ? 'found' : 'lost';
  const weights = getMatchWeights();

  const candidates = await Item.find({
    _id: { $ne: sourceItem._id },
    reportType: oppositeType,
    status: 'active',
    visibility: 'public',
  })
    .populate('reportedBy', 'name profileImage')
    .sort({ createdAt: -1 })
    .limit(150);

  const scored = candidates
    .map((candidate) => {
      const { score, breakdown, reasons } = scoreItemPair(sourceItem, candidate, weights);
      return {
        item: candidate,
        score,
        breakdown,
        reasons,
      };
    })
    .filter((entry) => entry.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return { weights, matches: scored };
};

module.exports = { getMatchWeights, scoreItemPair, findMatchesForItem };
