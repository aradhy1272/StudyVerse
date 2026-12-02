import Announcement from '../models/Announcement.js';
import Classroom from '../models/Classroom.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';
import { notifyStudentsAnnouncementPosted } from '../services/notificationService.js';

// Helper function to safely extract string ID
const getIdStr = (idOrDoc) => {
  if (!idOrDoc) return '';
  if (typeof idOrDoc === 'string') return idOrDoc;
  if (idOrDoc._id) return idOrDoc._id.toString();
  if (typeof idOrDoc.toString === 'function') return idOrDoc.toString();
  return String(idOrDoc);
};

// @desc    Get recent announcements across user's enrolled/owned classrooms
// @route   GET /api/announcements
// @access  Private
export const getRecentAnnouncements = async (req, res) => {
  try {
    let classroomIds = [];

    if (req.user.role === 'teacher') {
      const myClasses = await Classroom.find({ teacherId: req.user._id });
      classroomIds = myClasses.map((c) => c._id);
    } else {
      const enrollments = await Enrollment.find({ studentId: req.user._id, status: 'active' });
      const enrolledClassIdsFromModel = enrollments.map((e) => e.classroomId);

      const arrayEnrolledClasses = await Classroom.find({ students: req.user._id });
      const enrolledClassIdsFromArray = arrayEnrolledClasses.map((c) => c._id);

      classroomIds = [...new Set([...enrolledClassIdsFromModel, ...enrolledClassIdsFromArray])];
    }

    if (classroomIds.length === 0) {
      return res.json([]);
    }

    const announcements = await Announcement.find({ classroomId: { $in: classroomIds } })
      .populate('teacherId', 'name email avatar')
      .populate('classroomId', 'title subject code')
      .sort({ createdAt: -1 })
      .limit(6);

    return res.json(announcements);
  } catch (error) {
    console.error('Error fetching recent announcements:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch recent announcements', error: error.message });
  }
};

// @desc    Create a new announcement in a classroom
// @route   POST /api/classes/:classId/announcements or POST /api/announcements
// @access  Private (Teacher owner only)
export const createAnnouncement = async (req, res) => {
  try {
    const targetClassId = req.params.classId || req.body.classroomId;
    const { title, content } = req.body;

    const annTitle = typeof title === 'string' ? title.trim() : '';
    const annContent = typeof content === 'string' ? content.trim() : '';

    if (!targetClassId || !annTitle || !annContent) {
      return res.status(400).json({
        success: false,
        message: 'Classroom ID, title, and content are required fields',
      });
    }

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teacher permission required.',
      });
    }

    // Check classroom existence and ownership
    const classroom = await Classroom.findById(targetClassId);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    if (getIdStr(classroom.teacherId) !== getIdStr(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You do not own this classroom',
      });
    }

    const announcement = await Announcement.create({
      classroomId: targetClassId,
      teacherId: req.user._id,
      title: annTitle,
      content: annContent,
    });

    const populatedAnnouncement = await Announcement.findById(announcement._id).populate(
      'teacherId',
      'name email avatar'
    );

    // Trigger Notification for Enrolled Students via Service
    try {
      await notifyStudentsAnnouncementPosted({
        classroomId: targetClassId,
        announcementId: announcement._id,
        announcementTitle: annTitle,
        teacherId: req.user._id,
        req,
      });
    } catch (notifErr) {
      console.error('Error sending announcement notifications:', notifErr);
    }

    return res.status(201).json(populatedAnnouncement);
  } catch (error) {
    console.error('Error creating announcement:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create announcement',
      error: error.message,
    });
  }
};

// @desc    Get all announcements for a classroom (in reverse chronological order)
// @route   GET /api/classes/:classId/announcements or GET /api/announcements/class/:classId
// @access  Private (Teacher owner or Enrolled student)
export const getClassAnnouncements = async (req, res) => {
  try {
    const classId = req.params.classId || req.params.id;
    const classroom = await Classroom.findById(classId);

    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Verify access
    if (req.user.role === 'teacher') {
      if (getIdStr(classroom.teacherId) !== getIdStr(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view announcements for your own classroom.',
        });
      }
    } else if (req.user.role === 'student') {
      const isEnrolledInModel = await Enrollment.exists({
        studentId: req.user._id,
        classroomId: classId,
        status: 'active',
      });
      const isEnrolledInArray = classroom.students?.some(
        (s) => getIdStr(s) === getIdStr(req.user._id)
      );

      if (!isEnrolledInModel && !isEnrolledInArray) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this classroom.',
        });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only classroom members can view announcements.',
      });
    }

    // Fetch announcements in reverse chronological order
    const announcements = await Announcement.find({ classroomId: classId })
      .populate('teacherId', 'name email avatar')
      .sort({ createdAt: -1 });

    return res.json(announcements);
  } catch (error) {
    console.error('Error fetching class announcements:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch announcements',
      error: error.message,
    });
  }
};

// @desc    Update an announcement
// @route   PATCH /api/classes/:classId/announcements/:announcementId or PATCH /api/announcements/:id
// @access  Private (Teacher owner only)
export const updateAnnouncement = async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teacher permission required.',
      });
    }

    const targetId = req.params.announcementId || req.params.id;
    const announcement = await Announcement.findById(targetId);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    if (getIdStr(announcement.teacherId) !== getIdStr(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only edit your own announcements.',
      });
    }

    if (req.params.classId && getIdStr(announcement.classroomId) !== getIdStr(req.params.classId)) {
      return res.status(403).json({
        success: false,
        message: 'Announcement does not belong to the specified classroom.',
      });
    }

    const { title, content } = req.body;
    const hasTitle = title !== undefined;
    const hasContent = content !== undefined;
    const nextTitle = typeof title === 'string' ? title.trim() : '';
    const nextContent = typeof content === 'string' ? content.trim() : '';

    if (!hasTitle && !hasContent) {
      return res.status(400).json({
        success: false,
        message: 'Title or content is required to update an announcement.',
      });
    }
    if ((hasTitle && !nextTitle) || (hasContent && !nextContent)) {
      return res.status(400).json({
        success: false,
        message: 'Title and content cannot be empty.',
      });
    }

    if (hasTitle) announcement.title = nextTitle;
    if (hasContent) announcement.content = nextContent;

    await announcement.save();

    const updatedAnnouncement = await Announcement.findById(announcement._id).populate(
      'teacherId',
      'name email avatar'
    );

    return res.json(updatedAnnouncement);
  } catch (error) {
    console.error('Error updating announcement:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update announcement',
      error: error.message,
    });
  }
};

// @desc    Delete an announcement
// @route   DELETE /api/classes/:classId/announcements/:announcementId or DELETE /api/announcements/:id
// @access  Private (Teacher owner only)
export const deleteAnnouncement = async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teacher permission required.',
      });
    }

    const targetId = req.params.announcementId || req.params.id;
    const announcement = await Announcement.findById(targetId);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    if (getIdStr(announcement.teacherId) !== getIdStr(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only delete your own announcements.',
      });
    }

    if (req.params.classId && getIdStr(announcement.classroomId) !== getIdStr(req.params.classId)) {
      return res.status(403).json({
        success: false,
        message: 'Announcement does not belong to the specified classroom.',
      });
    }

    await announcement.deleteOne();

    return res.json({
      success: true,
      message: 'Announcement deleted successfully',
      _id: targetId,
    });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete announcement',
      error: error.message,
    });
  }
};

