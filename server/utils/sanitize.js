/**
 * Recursively removes keys starting with '$' or containing '.' to mitigate MongoDB operator injection.
 */
const sanitizeObject = (input) => {
  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const clean = {};
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObject(value);
    }
    return clean;
  }
  return input;
};

/**
 * Formats an Item document for public/authenticated responses while enforcing privacy rules:
 * - For 'found' items, identifyingCharacteristics are hidden from non-owners/non-admins
 *   so fraudulent claimants cannot copy private distinguishing details.
 * - Reporter email/phone are only exposed when permitted by contactPreference or to admin/owner.
 */
const sanitizeItemForViewer = (itemDoc, viewer = null) => {
  const item = itemDoc.toObject ? itemDoc.toObject() : { ...itemDoc };
  const viewerId = viewer ? String(viewer._id || viewer.id) : null;
  const reporterId = item.reportedBy?._id
    ? String(item.reportedBy._id)
    : String(item.reportedBy);

  const isOwner = Boolean(viewerId && viewerId === reporterId);
  const isAdmin = Boolean(viewer && viewer.role === 'admin');

  if (item.reportType === 'found' && !isOwner && !isAdmin) {
    delete item.identifyingCharacteristics;
  }

  if (item.reportedBy && typeof item.reportedBy === 'object') {
    const safeReporter = {
      _id: item.reportedBy._id,
      name: item.reportedBy.name,
      profileImage: item.reportedBy.profileImage || '',
    };

    if (isOwner || isAdmin) {
      safeReporter.email = item.reportedBy.email;
      safeReporter.phone = item.reportedBy.phone;
    } else if (item.contactPreference === 'email') {
      safeReporter.email = item.reportedBy.email;
    } else if (item.contactPreference === 'phone' && item.reportedBy.phone) {
      safeReporter.phone = item.reportedBy.phone;
    }

    item.reportedBy = safeReporter;
  }

  return item;
};

module.exports = { sanitizeObject, sanitizeItemForViewer };
