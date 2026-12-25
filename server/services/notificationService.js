const Notification = require('../models/Notification');

/**
 * Creates a single in-app notification safely without throwing if notification creation fails.
 */
const createNotification = async ({
  recipientId,
  title,
  message,
  type = 'system',
  relatedItemId = null,
  relatedClaimId = null,
}) => {
  try {
    if (!recipientId) return null;
    return await Notification.create({
      recipientId,
      title,
      message,
      type,
      relatedItemId,
      relatedClaimId,
    });
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
};

module.exports = { createNotification };
