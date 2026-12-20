import Enrollment from '../models/Enrollment.js';
import Classroom from '../models/Classroom.js';

/**
 * Middleware to verify that the requesting user is either:
 * - A teacher who owns the classroom (or an admin)
 * - A student actively enrolled in the classroom
 */
export const requireClassEnrollment = async (req, res, next) => {
  try {
    const classId = req.params.classId || req.params.id || req.body.classroomId;

    if (!classId) {
      return res.status(400).json({ success: false, message: 'Classroom ID is required' });
    }

    const classroom = await Classroom.findById(classId);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Admin has universal access
    if (req.user.role === 'admin') {
      req.classroom = classroom;
      return next();
    }

    // Teacher ownership check
    if (req.user.role === 'teacher') {
      if (classroom.teacherId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only access your own classrooms.',
        });
      }
      req.classroom = classroom;
      return next();
    }

    // Student enrollment check
    if (req.user.role === 'student') {
      const isEnrolledInModel = await Enrollment.exists({
        studentId: req.user._id,
        classroomId: classId,
        status: 'active',
      });

      const isEnrolledInArray = classroom.students?.some(
        (s) => (s._id || s).toString() === req.user._id.toString()
      );

      if (!isEnrolledInModel && !isEnrolledInArray) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden. You are not enrolled in this classroom.',
        });
      }

      req.classroom = classroom;
      return next();
    }

    return res.status(403).json({ success: false, message: 'Access denied.' });
  } catch (error) {
    console.error('Enrollment verification middleware error:', error);
    return res.status(500).json({ success: false, message: 'Authorization check failed', error: error.message });
  }
};
