import Bookmark from '../models/Bookmark.js';

export const getBookmarks = async (req, res) => {
  const bookmarks = await Bookmark.find({ user: req.user._id })
    .populate({
      path: 'itemRef',
      populate: [
        { path: 'subject', select: 'name code' },
        { path: 'uploader', select: 'name avatar' },
        { path: 'author', select: 'name avatar' },
        { path: 'creator', select: 'name avatar' },
      ],
    })
    .sort({ createdAt: -1 });

  res.json(bookmarks);
};

export const toggleBookmark = async (req, res) => {
  const { itemType, itemRef } = req.body;

  if (!itemType || !itemRef) {
    return res.status(400).json({ message: 'itemType and itemRef are required' });
  }

  const existing = await Bookmark.findOne({
    user: req.user._id,
    itemType,
    itemRef,
  });

  if (existing) {
    await Bookmark.findByIdAndDelete(existing._id);
    return res.json({ bookmarked: false, message: 'Bookmark removed' });
  } else {
    const bookmark = await Bookmark.create({
      user: req.user._id,
      itemType,
      itemRef,
    });
    return res.status(201).json({ bookmarked: true, bookmark, message: 'Saved to bookmarks' });
  }
};
