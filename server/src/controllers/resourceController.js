import path from 'path';
import Resource from '../models/Resource.js';
import Classroom from '../models/Classroom.js';
import Enrollment from '../models/Enrollment.js';
import Comment from '../models/Comment.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { uploadFileToCloudinary, deleteFileFromCloudinary } from '../utils/cloudinaryService.js';
import { awardXP } from '../utils/xpSystem.js';
import { notifyStudentsResourceUploaded } from '../services/notificationService.js';

// Helper to extract ID string safely
const getIdStr = (idOrDoc) => {
  if (!idOrDoc) return '';
  if (typeof idOrDoc === 'string') return idOrDoc;
  if (idOrDoc._id) return idOrDoc._id.toString();
  if (typeof idOrDoc.toString === 'function') return idOrDoc.toString();
  return String(idOrDoc);
};

// @desc    Get resources list (General / Subject filtered)
// @route   GET /api/resources
// @access  Public / Private
export const getResources = async (req, res) => {
  try {
    const { subject, topic, search, sort, classroomId } = req.query;
    let query = { status: { $ne: 'removed' } };

    if (classroomId) query.classroomId = classroomId;
    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'popular') sortOption = { downloadsCount: -1 };

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email avatar')
      .populate('uploader', 'name email avatar')
      .populate('classroomId', 'title subject code')
      .sort(sortOption);

    return res.json(resources);
  } catch (error) {
    console.error('Error fetching resources:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch resources', error: error.message });
  }
};

// @desc    Get single resource details by ID
// @route   GET /api/resources/:id
// @access  Private (Classroom members or global)
export const getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('uploadedBy', 'name email avatar')
      .populate('uploader', 'name email avatar')
      .populate('classroomId', 'title subject teacherId students');

    if (!resource || resource.status === 'removed') {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    // Verify classroom membership if resource is bound to a classroom
    if (resource.classroomId) {
      const classroom = resource.classroomId;
      if (req.user?.role === 'teacher') {
        if (
          getIdStr(classroom.teacherId) !== getIdStr(req.user._id) &&
          getIdStr(resource.uploadedBy) !== getIdStr(req.user._id) &&
          req.user.role !== 'admin'
        ) {
          return res.status(403).json({ success: false, message: 'Access denied to this classroom resource' });
        }
      } else if (req.user?.role === 'student') {
        const isEnrolledInModel = await Enrollment.exists({
          studentId: req.user._id,
          classroomId: classroom._id,
          status: 'active',
        });
        const isEnrolledInArray = classroom.students?.some(
          (s) => getIdStr(s) === getIdStr(req.user._id)
        );

        if (!isEnrolledInModel && !isEnrolledInArray) {
          return res
            .status(403)
            .json({ success: false, message: 'You must be enrolled in the classroom to access this resource.' });
        }
      }
    }

    const comments = await Comment.find({ resourceId: req.params.id }).populate('author', 'name avatar');

    return res.json({ resource, comments });
  } catch (error) {
    console.error('Error fetching resource details:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch resource details', error: error.message });
  }
};

// @desc    Get classroom resources
// @route   GET /api/classes/:classId/resources or GET /api/resources/class/:classId
// @access  Private (Classroom teacher or enrolled student)
export const getClassResources = async (req, res) => {
  try {
    const classId = req.params.classId || req.params.id || req.query.classroomId;
    if (!classId) {
      return res.status(400).json({ success: false, message: 'Classroom ID is required' });
    }

    const classroom = await Classroom.findById(classId);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Verify authorization
    if (req.user.role === 'teacher') {
      if (getIdStr(classroom.teacherId) !== getIdStr(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view resources for your own classroom.',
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
        message: 'Access denied. Only classroom members can view resources.',
      });
    }

    const resources = await Resource.find({ classroomId: classId, status: { $ne: 'removed' } })
      .populate('uploadedBy', 'name email avatar')
      .populate('uploader', 'name email avatar')
      .sort({ createdAt: -1 });

    return res.json(resources);
  } catch (error) {
    console.error('Error fetching classroom resources:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch resources', error: error.message });
  }
};

// @desc    Upload new resource (Cloudinary workflow)
// @route   POST /api/resources
// @access  Private (Teacher owner only)
export const createResource = async (req, res) => {
  try {
    const { title, description, classroomId } = req.body;

    const resTitle = typeof title === 'string' ? title.trim() : '';
    const resDesc = typeof description === 'string' ? description.trim() : '';

    if (!resTitle) {
      return res.status(400).json({
        success: false,
        message: 'Resource title is a required field',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a resource file (PDF, DOC/DOCX, PPT/PPTX, or Image) to upload',
      });
    }

    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only teachers can upload classroom resources.',
      });
    }

    // Check classroom existence and ownership if classroomId is provided
    if (classroomId) {
      const classroom = await Classroom.findById(classroomId);
      if (!classroom) {
        return res.status(404).json({ success: false, message: 'Classroom not found' });
      }

      if (getIdStr(classroom.teacherId) !== getIdStr(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only upload resources to your own classroom.',
        });
      }
    }

    // Process file upload to Cloudinary (or local fallback)
    const { fileUrl, publicId } = await uploadFileToCloudinary(req.file.path, req.file.originalname);

    // Normalize fileType
    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext);
    const fileType = isImage ? 'image' : ext || 'pdf';

    const resource = await Resource.create({
      title: resTitle,
      description: resDesc,
      classroomId,
      uploadedBy: req.user._id,
      uploader: req.user._id,
      fileUrl,
      fileType,
      fileSize: req.file.size || 0,
      publicId,
      fileName: req.file.originalname,
    });

    const populatedResource = await Resource.findById(resource._id)
      .populate('uploadedBy', 'name email avatar')
      .populate('uploader', 'name email avatar')
      .populate('classroomId', 'title subject code');

    // Award XP to teacher for sharing resource
    try {
      await awardXP(req.user._id, 20, 'resource_upload', `Shared resource "${resTitle}"`);
    } catch (e) {
      console.error('Error awarding XP:', e);
    }

    // Trigger Notification for Enrolled Students
    if (classroomId) {
      try {
        await notifyStudentsResourceUploaded({
          classroomId,
          resourceId: resource._id,
          resourceTitle: resTitle,
          teacherId: req.user._id,
          req,
        });
      } catch (notifErr) {
        console.error('Error sending resource uploaded notifications:', notifErr);
      }
    }

    return res.status(201).json(populatedResource);
  } catch (error) {
    console.error('Error creating resource:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload resource',
      error: error.message,
    });
  }
};

// @desc    Delete a resource
// @route   DELETE /api/resources/:id
// @access  Private (Classroom Teacher owner only)
export const deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource || resource.status === 'removed') {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    let isAuthorized = false;
    if (req.user.role === 'admin') {
      isAuthorized = true;
    } else if (req.user.role === 'teacher') {
      if (
        getIdStr(resource.uploadedBy) === getIdStr(req.user._id) ||
        getIdStr(resource.uploader) === getIdStr(req.user._id)
      ) {
        isAuthorized = true;
      } else if (resource.classroomId) {
        const classroom = await Classroom.findById(resource.classroomId);
        if (classroom && getIdStr(classroom.teacherId) === getIdStr(req.user._id)) {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the classroom teacher can delete resources.',
      });
    }

    // Delete file from Cloudinary / local storage
    if (resource.publicId) {
      await deleteFileFromCloudinary(resource.publicId);
    }

    await resource.deleteOne();

    return res.json({
      success: true,
      message: 'Resource deleted successfully',
      _id: req.params.id,
    });
  } catch (error) {
    console.error('Error deleting resource:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete resource',
      error: error.message,
    });
  }
};

export const downloadResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource || resource.status === 'removed') {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    resource.downloadsCount += 1;
    await resource.save();

    return res.json({ downloadsCount: resource.downloadsCount, fileUrl: resource.fileUrl });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to process download', error: error.message });
  }
};

export const rateResource = async (req, res) => {
  return res.json({ success: true });
};

export const addComment = async (req, res) => {
  return res.json({ success: true });
};

export const reportResource = async (req, res) => {
  return res.json({ success: true });
};
