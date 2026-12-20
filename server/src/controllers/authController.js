import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'studyverse_super_secret_jwt_key_2026', {
    expiresIn: '30d',
  });
};

const serializeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  profileImage: user.profileImage || user.avatar || '',
  avatar: user.avatar || user.profileImage || '',
  bio: user.bio,
  studyGoal: user.studyGoal,
  totalXP: user.totalXP,
  streak: user.streak,
});

const validateCredentials = ({ name, email, password, role }) => {
  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
    return 'Name must be at least 2 characters long';
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please provide a valid email address';
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (role !== undefined && !['teacher', 'student'].includes(role)) {
    return 'Role must be either teacher or student';
  }
  return null;
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!role) {
      return res.status(400).json({ message: 'Role must be either teacher or student' });
    }

    const validationError = validateCredentials({ name, email, password, role });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: 'A user with this email address already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      profileImage: '',
    });

    return res.status(201).json({ ...serializeUser(user), token: generateToken(user._id) });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({ message: error.message || 'Registration failed' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const validationError = validateCredentials({ email, password });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

    if (user && (await user.matchPassword(password))) {
      if (user.status === 'disabled') {
        return res.status(403).json({ message: 'Your account has been disabled by an administrator' });
      }

      user.lastActiveDate = new Date();
      await user.save();

      return res.json({ ...serializeUser(user), token: generateToken(user._id) });
    } else {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ message: error.message || 'Login failed' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('followedSubjects')
      .populate('badges');
    return res.json(serializeUser(user));
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch user profile' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.bio = req.body.bio !== undefined ? req.body.bio : user.bio;
      user.studyGoal = req.body.studyGoal !== undefined ? req.body.studyGoal : user.studyGoal;
      user.avatar = req.body.avatar || user.avatar;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();
      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        avatar: updatedUser.avatar,
        bio: updatedUser.bio,
        studyGoal: updatedUser.studyGoal,
        totalXP: updatedUser.totalXP,
        streak: updatedUser.streak,
      });
    } else {
      return res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update profile' });
  }
};
