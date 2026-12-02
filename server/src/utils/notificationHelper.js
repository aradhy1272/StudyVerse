import Notification from '../models/Notification.js';

/**
 * Creates a notification in DB and emits real-time Socket.IO event to recipient room.
 */
export const createNotification = async ({
  userId,
  type,
  title,
  message,
  relatedId = null,
  relatedModel = '',
  link = '',
  sender = null,
  req = null,
}) => {
  try {
    if (!userId || !type || !title || !message) {
      console.error('[Notification Helper]: Missing required notification fields');
      return null;
    }

    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      link,
      sender,
      read: false,
    });

    // Emit Socket.IO real-time notification event if req.io is available
    if (req && req.io) {
      req.io.to(userId.toString()).emit('notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('[Notification Helper Error]:', error);
    return null;
  }
};

/**
 * Creates notifications for multiple recipients in bulk and emits Socket.IO events.
 */
export const createBulkNotifications = async ({
  userIds = [],
  type,
  title,
  message,
  relatedId = null,
  relatedModel = '',
  link = '',
  sender = null,
  req = null,
}) => {
  try {
    const validUserIds = [...new Set(userIds.map((id) => id?.toString()).filter(Boolean))];
    if (validUserIds.length === 0) return [];

    const docs = validUserIds.map((userId) => ({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      link,
      sender,
      read: false,
    }));

    const notifications = await Notification.insertMany(docs);

    if (req && req.io) {
      notifications.forEach((notif) => {
        req.io.to(notif.userId.toString()).emit('notification', notif);
      });
    }

    return notifications;
  } catch (error) {
    console.error('[Bulk Notification Helper Error]:', error);
    return [];
  }
};
