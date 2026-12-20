import Notification from '../models/Notification.js';

// @desc    Get logged in user notifications (Paginated & User-specific)
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const filter = req.query.filter || 'all';
    const skip = (page - 1) * limit;

    const baseQuery = {
      $or: [{ recipientId: userId }, { userId: userId }],
    };

    if (filter === 'unread') {
      baseQuery.$and = [{ $or: [{ isRead: false }, { read: false }] }];
    } else if (filter === 'read') {
      baseQuery.$and = [{ $or: [{ isRead: true }, { read: true }] }];
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(baseQuery)
        .populate('sender', 'name avatar')
        .populate('studentId', 'name avatar email')
        .populate('classroomId', 'title subject classCode')
        .populate('resourceId', 'title fileType')
        .populate('quizId', 'title durationMinutes')
        .populate('announcementId', 'title content')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(baseQuery),
      Notification.countDocuments({
        $or: [{ recipientId: userId }, { userId: userId }],
        $or: [{ isRead: false }, { read: false }],
      }),
    ]);

    return res.json({
      notifications,
      unreadCount,
      page,
      limit,
      total,
      hasMore: skip + notifications.length < total,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
  }
};

// @desc    Get unread notifications count for logged in user
// @route   GET /api/notifications/unread-count
// @access  Private
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user._id;
    const count = await Notification.countDocuments({
      $or: [{ recipientId: userId }, { userId: userId }],
      $or: [{ isRead: false }, { read: false }],
    });

    return res.json({ count });
  } catch (error) {
    console.error('Error fetching unread notification count:', error);
    return res.status(500).json({ message: 'Failed to fetch unread count', error: error.message });
  }
};

// @desc    Mark a single notification as read (Enforces recipient ownership)
// @route   PATCH /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (id === 'read-all' || id === 'all') {
      await Notification.updateMany(
        { $or: [{ recipientId: userId }, { userId: userId }], $or: [{ isRead: false }, { read: false }] },
        { $set: { isRead: true, read: true } }
      );
      return res.json({ message: 'All notifications marked as read' });
    }

    const notification = await Notification.findById(id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    // Verify recipient ownership
    const ownerId = (notification.recipientId || notification.userId)?.toString();
    if (ownerId !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. You cannot modify notifications for another user.' });
    }

    notification.isRead = true;
    notification.read = true;
    await notification.save();

    return res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return res.status(500).json({ message: 'Failed to mark notification as read', error: error.message });
  }
};

// @desc    Mark all user notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany(
      { $or: [{ recipientId: userId }, { userId: userId }], $or: [{ isRead: false }, { read: false }] },
      { $set: { isRead: true, read: true } }
    );

    return res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return res.status(500).json({ message: 'Failed to mark all as read', error: error.message });
  }
};

// @desc    Delete a notification (Enforces recipient ownership)
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findById(id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    const ownerId = (notification.recipientId || notification.userId)?.toString();
    if (ownerId !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. You cannot delete notifications for another user.' });
    }

    await notification.deleteOne();

    return res.json({ message: 'Notification deleted successfully', _id: id });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return res.status(500).json({ message: 'Failed to delete notification', error: error.message });
  }
};
