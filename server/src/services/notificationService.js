import Notification from '../models/Notification.js';
import Enrollment from '../models/Enrollment.js';
import Classroom from '../models/Classroom.js';

/**
 * Helper to safely emit Socket.IO event to recipient room user:${recipientId}
 */
const emitSocketNotification = (req, recipientId, notificationDoc) => {
  if (!req || !req.io || !recipientId) return;

  try {
    const targetRoom = `user:${recipientId.toString()}`;
    req.io.to(targetRoom).emit('notification:new', notificationDoc);
    // Also emit legacy 'notification' event for backward compatibility
    req.io.to(recipientId.toString()).emit('notification', notificationDoc);
  } catch (err) {
    console.error('[Socket.IO Emission Error]:', err);
  }
};

/**
 * EVENT 1: Student joins a classroom -> Notify classroom teacher
 */
export const notifyTeacherStudentJoined = async ({ classroomId, studentId, studentName = 'A student', req = null }) => {
  try {
    const classroom = await Classroom.findById(classroomId);
    if (!classroom || !classroom.teacherId) return null;

    const teacherId = classroom.teacherId;

    // Prevent duplicate join notification for same student and classroom if unread exists
    const existing = await Notification.findOne({
      recipientId: teacherId,
      type: 'STUDENT_JOINED_CLASS',
      classroomId,
      studentId,
      isRead: false,
    });
    if (existing) return existing;

    const notification = await Notification.create({
      recipientId: teacherId,
      recipientRole: 'teacher',
      type: 'STUDENT_JOINED_CLASS',
      title: 'New Student Joined',
      message: `${studentName} joined ${classroom.title}`,
      classroomId: classroom._id,
      studentId,
      sender: studentId,
      link: `/teacher/classes/${classroom._id}`,
      isRead: false,
    });

    emitSocketNotification(req, teacherId, notification);
    return notification;
  } catch (error) {
    console.error('[Notification Service - notifyTeacherStudentJoined Error]:', error);
    return null;
  }
};

/**
 * EVENT 2: Teacher uploads resource -> Notify active enrolled students
 */
export const notifyStudentsResourceUploaded = async ({ classroomId, resourceId, resourceTitle, teacherId = null, req = null }) => {
  try {
    if (!classroomId || !resourceId) return [];

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return [];

    const enrollments = await Enrollment.find({ classroomId, status: 'active' });
    const studentIdsFromModel = enrollments.map((e) => e.studentId);
    const studentIdsFromArray = classroom.students || [];

    const allStudentIds = [
      ...new Set([...studentIdsFromModel, ...studentIdsFromArray].map((id) => id?.toString())),
    ].filter((id) => id && id !== (teacherId || classroom.teacherId)?.toString());

    if (allStudentIds.length === 0) return [];

    const docs = allStudentIds.map((studentId) => ({
      recipientId: studentId,
      recipientRole: 'student',
      type: 'RESOURCE_UPLOADED',
      title: 'New Resource Added',
      message: `"${resourceTitle || 'Resource'}" was added to ${classroom.title}`,
      classroomId,
      resourceId,
      sender: teacherId || classroom.teacherId,
      link: `/student/classes/${classroomId}`,
      isRead: false,
    }));

    const notifications = await Notification.insertMany(docs);

    notifications.forEach((notif) => {
      emitSocketNotification(req, notif.recipientId, notif);
    });

    return notifications;
  } catch (error) {
    console.error('[Notification Service - notifyStudentsResourceUploaded Error]:', error);
    return [];
  }
};

/**
 * EVENT 3: Teacher posts announcement -> Notify active enrolled students
 */
export const notifyStudentsAnnouncementPosted = async ({ classroomId, announcementId, announcementTitle, teacherId = null, req = null }) => {
  try {
    if (!classroomId || !announcementId) return [];

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return [];

    const enrollments = await Enrollment.find({ classroomId, status: 'active' });
    const studentIdsFromModel = enrollments.map((e) => e.studentId);
    const studentIdsFromArray = classroom.students || [];

    const allStudentIds = [
      ...new Set([...studentIdsFromModel, ...studentIdsFromArray].map((id) => id?.toString())),
    ].filter((id) => id && id !== (teacherId || classroom.teacherId)?.toString());

    if (allStudentIds.length === 0) return [];

    const docs = allStudentIds.map((studentId) => ({
      recipientId: studentId,
      recipientRole: 'student',
      type: 'ANNOUNCEMENT_POSTED',
      title: 'New Announcement',
      message: `New announcement in ${classroom.title}: ${announcementTitle || 'Check class stream'}`,
      classroomId,
      announcementId,
      sender: teacherId || classroom.teacherId,
      link: `/student/classes/${classroomId}`,
      isRead: false,
    }));

    const notifications = await Notification.insertMany(docs);

    notifications.forEach((notif) => {
      emitSocketNotification(req, notif.recipientId, notif);
    });

    return notifications;
  } catch (error) {
    console.error('[Notification Service - notifyStudentsAnnouncementPosted Error]:', error);
    return [];
  }
};

/**
 * EVENT 4: Teacher publishes quiz -> Notify active enrolled students (ONLY if status is published)
 */
export const notifyStudentsQuizPublished = async ({ classroomId, quizId, quizTitle, teacherId = null, status = 'published', req = null }) => {
  try {
    if (status === 'draft') return [];
    if (!classroomId || !quizId) return [];

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return [];

    const enrollments = await Enrollment.find({ classroomId, status: 'active' });
    const studentIdsFromModel = enrollments.map((e) => e.studentId);
    const studentIdsFromArray = classroom.students || [];

    const allStudentIds = [
      ...new Set([...studentIdsFromModel, ...studentIdsFromArray].map((id) => id?.toString())),
    ].filter((id) => id && id !== (teacherId || classroom.teacherId)?.toString());

    if (allStudentIds.length === 0) return [];

    const docs = allStudentIds.map((studentId) => ({
      recipientId: studentId,
      recipientRole: 'student',
      type: 'QUIZ_CREATED',
      title: 'New Quiz Available',
      message: `"${quizTitle || 'Quiz'}" is now available in ${classroom.title}`,
      classroomId,
      quizId,
      sender: teacherId || classroom.teacherId,
      link: `/student/classes/${classroomId}`,
      isRead: false,
    }));

    const notifications = await Notification.insertMany(docs);

    notifications.forEach((notif) => {
      emitSocketNotification(req, notif.recipientId, notif);
    });

    return notifications;
  } catch (error) {
    console.error('[Notification Service - notifyStudentsQuizPublished Error]:', error);
    return [];
  }
};
