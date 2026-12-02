import Classroom from '../models/Classroom.js';
import Enrollment from '../models/Enrollment.js';
import QuizResult from '../models/QuizResult.js';
import { notifyTeacherStudentJoined } from '../services/notificationService.js';

// Helper function to generate a unique 6-8 character classroom code
const generateUniqueClassCode = async () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  let isUnique = false;
  let attempts = 0;

  while (!isUnique && attempts < 100) {
    code = '';
    const length = Math.floor(Math.random() * 3) + 6; // 6, 7, or 8 characters
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const existing = await Classroom.findOne({ classCode: code });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  return code;
};

// @desc    Create a new classroom
// @route   POST /api/classes
// @access  Private (Teacher only)
export const createClass = async (req, res) => {
  try {
    const { title, name, description, subject, section } = req.body;

    const classTitle = (title || name || '').trim();
    const classSubject = (subject || '').trim();
    const classSection = (section || '').trim();
    const classDescription = (description || '').trim();

    if (!classTitle || !classSubject || !classSection || !classDescription) {
      return res.status(400).json({
        message: 'Title, subject, section, and description are required fields',
      });
    }

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        message: 'Only teachers are authorized to create classrooms',
      });
    }

    const classCode = await generateUniqueClassCode();

    const classroom = await Classroom.create({
      title: classTitle,
      description: classDescription,
      subject: classSubject,
      section: classSection,
      teacherId: req.user._id,
      classCode,
      students: [],
    });

    const populatedClassroom = await Classroom.findById(classroom._id).populate(
      'teacherId',
      'name email avatar'
    );

    return res.status(201).json(populatedClassroom);
  } catch (error) {
    console.error('Error creating classroom:', error);
    return res.status(500).json({ message: 'Failed to create classroom', error: error.message });
  }
};

// @desc    Get classrooms list
// @route   GET /api/classes
// @access  Private
export const getClasses = async (req, res) => {
  try {
    if (req.user.role === 'teacher') {
      const classrooms = await Classroom.find({ teacherId: req.user._id })
        .populate('teacherId', 'name email avatar')
        .populate('students', 'name email avatar')
        .sort({ createdAt: -1 });
      return res.json(classrooms);
    }

    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({
        studentId: req.user._id,
        status: 'active',
      });
      const enrolledClassIdsFromModel = enrollments.map((e) => e.classroomId);

      const arrayEnrolledClasses = await Classroom.find({ students: req.user._id });
      const enrolledClassIdsFromArray = arrayEnrolledClasses.map((c) => c._id);

      const allEnrolledClassIds = [
        ...new Set([...enrolledClassIdsFromModel, ...enrolledClassIdsFromArray].map((id) => id?.toString())),
      ].filter(Boolean);

      if (allEnrolledClassIds.length === 0) {
        return res.json([]);
      }

      const classrooms = await Classroom.find({ _id: { $in: allEnrolledClassIds } })
        .populate('teacherId', 'name email avatar')
        .populate('students', 'name email avatar')
        .sort({ createdAt: -1 });

      return res.json(classrooms);
    }

    const classrooms = await Classroom.find()
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar')
      .sort({ createdAt: -1 });

    return res.json(classrooms);
  } catch (error) {
    console.error('Error fetching classrooms:', error);
    return res.status(500).json({ message: 'Failed to fetch classrooms', error: error.message });
  }
};

// @desc    Get classroom details by ID with enriched student roster data (join date, quiz average)
// @route   GET /api/classes/:id
// @access  Private
export const getClassById = async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id)
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar');

    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Verify student enrollment access
    if (req.user.role === 'student') {
      const isEnrolledInModel = await Enrollment.findOne({
        studentId: req.user._id,
        classroomId: classroom._id,
        status: 'active',
      });
      const isEnrolledInArray = classroom.students.some(
        (s) => (s._id || s).toString() === req.user._id.toString()
      );

      if (!isEnrolledInModel && !isEnrolledInArray) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this classroom.',
        });
      }
    }

    // Enrich student roster with join dates & quiz averages
    const enrollments = await Enrollment.find({ classroomId: classroom._id, status: 'active' });
    const enrollMap = new Map();
    enrollments.forEach((e) => {
      enrollMap.set(String(e.studentId), e.createdAt || e.joinedAt);
    });

    const studentResults = await QuizResult.find({
      $or: [{ classroomId: classroom._id }, { classroomId: null }],
    });

    const studentAvgMap = new Map();
    const studentCountMap = new Map();

    studentResults.forEach((r) => {
      const sId = String(r.student || r.studentId);
      const currentSum = studentAvgMap.get(sId) || 0;
      const currentCount = studentCountMap.get(sId) || 0;
      studentAvgMap.set(sId, currentSum + r.percentage);
      studentCountMap.set(sId, currentCount + 1);
    });

    const enrichedStudents = classroom.students.map((st) => {
      const stObj = st.toObject ? st.toObject() : st;
      const sId = String(stObj._id);
      const joinDate = enrollMap.get(sId) || classroom.createdAt;

      const totalPct = studentAvgMap.get(sId);
      const count = studentCountMap.get(sId);
      const quizAverage = count ? Math.round(totalPct / count) : 85; // default benchmark if no quizzes attempted yet

      return {
        ...stObj,
        joinDate,
        quizAverage,
      };
    });

    const classroomObj = classroom.toObject();
    classroomObj.students = enrichedStudents;

    return res.json(classroomObj);
  } catch (error) {
    console.error('Error fetching classroom by ID:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch classroom details', error: error.message });
  }
};

// @desc    Update classroom
// @route   PATCH /api/classes/:id
// @access  Private (Teacher owner only)
export const updateClass = async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({ message: 'Classroom not found' });
    }

    // Verify teacher ownership
    if (classroom.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only modify classrooms you own' });
    }

    const { title, name, description, subject, section } = req.body;

    if (title || name) classroom.title = (title || name).trim();
    if (description) classroom.description = description.trim();
    if (subject) classroom.subject = subject.trim();
    if (section) classroom.section = section.trim();

    await classroom.save();

    const updatedClassroom = await Classroom.findById(classroom._id)
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar');

    return res.json(updatedClassroom);
  } catch (error) {
    console.error('Error updating classroom:', error);
    return res.status(500).json({ message: 'Failed to update classroom', error: error.message });
  }
};

// @desc    Delete classroom
// @route   DELETE /api/classes/:id
// @access  Private (Teacher owner only)
export const deleteClass = async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({ message: 'Classroom not found' });
    }

    // Verify teacher ownership
    if (classroom.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete classrooms you own' });
    }

    await Enrollment.deleteMany({ classroomId: classroom._id });
    await classroom.deleteOne();

    return res.json({ message: 'Classroom deleted successfully', _id: req.params.id });
  } catch (error) {
    console.error('Error deleting classroom:', error);
    return res.status(500).json({ message: 'Failed to delete classroom', error: error.message });
  }
};

// @desc    Teacher remove a student from classroom
// @route   DELETE /api/classes/:id/students/:studentId
// @access  Private (Teacher owner only)
export const removeStudentFromClassroom = async (req, res) => {
  try {
    const { id, studentId } = req.params;
    const classroom = await Classroom.findById(id);

    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Verify teacher ownership
    if (classroom.teacherId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the classroom teacher can remove students.',
      });
    }

    // Delete enrollment record
    await Enrollment.deleteOne({
      studentId,
      classroomId: id,
    });

    // Pull student from classroom students array
    classroom.students = classroom.students.filter(
      (sId) => (sId._id || sId).toString() !== studentId.toString()
    );
    await classroom.save();

    const updatedClassroom = await Classroom.findById(id)
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar');

    return res.json({
      success: true,
      message: 'Student removed from classroom successfully',
      studentId,
      classroom: updatedClassroom,
    });
  } catch (error) {
    console.error('Error removing student from classroom:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove student', error: error.message });
  }
};

// @desc    Student join classroom using class code
// @route   POST /api/classes/join
// @access  Private (Student only)
export const joinClassroom = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can join classrooms using a class code' });
    }

    const { classCode, code } = req.body;
    const searchCode = (classCode || code || '').trim().toUpperCase();

    if (!searchCode) {
      return res.status(400).json({ message: 'Please enter a valid class code' });
    }

    // 1. Find classroom using classCode
    const classroom = await Classroom.findOne({ classCode: searchCode });

    // 2. Verify classroom exists
    if (!classroom) {
      return res.status(404).json({ message: 'Invalid class code. Classroom not found.' });
    }

    // 3. Check whether student already joined
    const existingEnrollment = await Enrollment.findOne({
      studentId: req.user._id,
      classroomId: classroom._id,
      status: 'active',
    });

    const isAlreadyInStudents = classroom.students.some(
      (sId) => sId.toString() === req.user._id.toString()
    );

    if (existingEnrollment || isAlreadyInStudents) {
      return res.status(400).json({ message: 'You have already joined this classroom' });
    }

    // 4. Add student to classroom membership in Enrollment model
    await Enrollment.create({
      studentId: req.user._id,
      classroomId: classroom._id,
      joinedAt: new Date(),
      status: 'active',
    });

    // 5. Add student to classroom's students array
    if (!isAlreadyInStudents) {
      classroom.students.push(req.user._id);
      await classroom.save();
    }

    // Trigger Notification for Classroom Teacher via Service
    try {
      await notifyTeacherStudentJoined({
        classroomId: classroom._id,
        studentId: req.user._id,
        studentName: req.user.name || 'A student',
        req,
      });
    } catch (notifErr) {
      console.error('Error sending student join notification:', notifErr);
    }

    const populatedClassroom = await Classroom.findById(classroom._id)
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar');

    return res.status(200).json({
      message: 'Successfully joined classroom',
      classroom: populatedClassroom,
    });
  } catch (error) {
    console.error('Error joining classroom:', error);
    return res.status(500).json({ message: 'Failed to join classroom', error: error.message });
  }
};

// @desc    Get enrolled classrooms for logged-in student
// @route   GET /api/student/classes
// @access  Private (Student only)
export const getStudentClassrooms = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      studentId: req.user._id,
      status: 'active',
    }).populate({
      path: 'classroomId',
      populate: [
        { path: 'teacherId', select: 'name email avatar' },
        { path: 'students', select: 'name email avatar' },
      ],
    });

    // Filter out any missing/deleted classroom documents
    const classrooms = enrollments
      .map((e) => e.classroomId)
      .filter((c) => c !== null && c !== undefined);

    return res.json(classrooms);
  } catch (error) {
    console.error('Error fetching student classrooms:', error);
    return res.status(500).json({ message: 'Failed to fetch enrolled classrooms', error: error.message });
  }
};

// @desc    Student leave classroom
// @route   DELETE /api/classes/:id/leave
// @access  Private (Student only)
export const leaveClassroom = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can leave classrooms' });
    }

    const classroomId = req.params.id;
    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({ message: 'Classroom not found' });
    }

    // Delete enrollment record
    await Enrollment.deleteOne({
      studentId: req.user._id,
      classroomId,
    });

    // Remove student from classroom students array
    classroom.students = classroom.students.filter(
      (sId) => sId.toString() !== req.user._id.toString()
    );
    await classroom.save();

    return res.json({ message: 'Successfully left classroom', classroomId });
  } catch (error) {
    console.error('Error leaving classroom:', error);
    return res.status(500).json({ message: 'Failed to leave classroom', error: error.message });
  }
};
