import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Subject from '../models/Subject.js';
import Resource from '../models/Resource.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Quiz from '../models/Quiz.js';
import FlashcardDeck from '../models/FlashcardDeck.js';
import StudyPlan from '../models/StudyPlan.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    console.log('[Seeding Database]: Clearing existing collections...');
    await User.deleteMany();
    await Subject.deleteMany();
    await Resource.deleteMany();
    await Question.deleteMany();
    await Answer.deleteMany();
    await Quiz.deleteMany();
    await FlashcardDeck.deleteMany();
    await StudyPlan.deleteMany();
    await Badge.deleteMany();
    await Notification.deleteMany();

    console.log('[Seeding Database]: Inserting Badges...');
    const badges = await Badge.insertMany([
      {
        name: 'Novice Scholar',
        description: 'Earn your first 20 XP on StudyVerse',
        icon: 'Award',
        requirementType: 'totalXP',
        thresholdValue: 20,
      },
      {
        name: 'Resource Guru',
        description: 'Earn 100 XP sharing knowledge',
        icon: 'BookOpen',
        requirementType: 'totalXP',
        thresholdValue: 100,
      },
      {
        name: 'Streak Master',
        description: 'Maintain a 5-day continuous learning streak',
        icon: 'Zap',
        requirementType: 'streak',
        thresholdValue: 5,
      },
      {
        name: 'Grandmaster',
        description: 'Reach 500 XP and dominate the leaderboard',
        icon: 'Crown',
        requirementType: 'totalXP',
        thresholdValue: 500,
      },
    ]);

    console.log('[Seeding Database]: Creating Users...');
    const adminUser = await User.create({
      name: 'Admin Moderator',
      email: 'admin@studyverse.com',
      password: 'adminpassword123',
      role: 'admin',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
      bio: 'Platform administrator keeping StudyVerse safe and active.',
      totalXP: 550,
      streak: 7,
      badges: [badges[0]._id, badges[1]._id, badges[3]._id],
    });

    const studentAlex = await User.create({
      name: 'Alex Johnson',
      email: 'alex@studyverse.com',
      password: 'password123',
      role: 'student',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
      bio: 'Computer Science Major @ University. Passionate about AI & Data Structures.',
      studyGoal: 'Master Algorithms & crack system design interviews',
      totalXP: 240,
      streak: 4,
      badges: [badges[0]._id, badges[1]._id],
    });

    const studentSarah = await User.create({
      name: 'Sarah Chen',
      email: 'sarah@studyverse.com',
      password: 'password123',
      role: 'student',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
      bio: 'Full Stack & Cloud Systems Enthusiast. Love writing clean code.',
      studyGoal: 'Maintain top 5 spot on global leaderboard & complete weekly goals',
      totalXP: 380,
      streak: 6,
      badges: [badges[0]._id, badges[1]._id, badges[2]._id],
    });

    console.log('[Seeding Database]: Creating Subjects...');
    const subjects = await Subject.insertMany([
      {
        name: 'Data Structures & Algorithms',
        code: 'CS201',
        description: 'Master arrays, linked lists, trees, graphs, dynamic programming, and algorithm complexity analysis.',
        category: 'Computer Science',
        icon: 'Cpu',
        topics: ['Arrays & Strings', 'Trees & Graphs', 'Dynamic Programming', 'Sorting & Searching'],
        followerCount: 2,
      },
      {
        name: 'Operating Systems',
        code: 'CS301',
        description: 'Process management, concurrency, deadlocks, memory virtualization, and file system architecture.',
        category: 'Computer Science',
        icon: 'Terminal',
        topics: ['Process Synchronization', 'Memory Management', 'File Systems', 'CPU Scheduling'],
        followerCount: 2,
      },
      {
        name: 'Database Management Systems',
        code: 'CS302',
        description: 'Relational algebra, SQL, normalization, ACID transactions, indexing, and NoSQL databases.',
        category: 'Computer Science',
        icon: 'Database',
        topics: ['SQL Queries', 'Normalization', 'Indexing & B-Trees', 'MongoDB & NoSQL'],
        followerCount: 1,
      },
      {
        name: 'Web Development & Node.js',
        code: 'CS401',
        description: 'Full-stack development using React, Express, REST APIs, asynchronous JavaScript, and WebSockets.',
        category: 'Software Engineering',
        icon: 'Code',
        topics: ['React Components', 'Express REST API', 'MongoDB Integration', 'Authentication & JWT'],
        followerCount: 2,
      },
    ]);

    // Update user followed subjects
    studentAlex.followedSubjects = [subjects[0]._id, subjects[1]._id, subjects[3]._id];
    await studentAlex.save();
    studentSarah.followedSubjects = [subjects[0]._id, subjects[2]._id, subjects[3]._id];
    await studentSarah.save();

    console.log('[Seeding Database]: Creating Resources...');
    await Resource.create({
      title: 'Complete Data Structures Cheatsheet (Trees & Graphs)',
      description: 'Comprehensive 12-page summary guide covering BST traversals, Dijkstra algorithm step-by-step, and Graph cycle detection.',
      fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      fileType: 'pdf',
      fileName: 'DSA_Cheatsheet_2026.pdf',
      subject: subjects[0]._id,
      topic: 'Trees & Graphs',
      tags: ['Cheatsheet', 'Trees', 'Graphs', 'Algorithms'],
      uploader: studentSarah._id,
      downloadsCount: 42,
      ratingAverage: 4.9,
      ratingCount: 8,
      ratings: [{ user: studentAlex._id, rating: 5 }],
    });

    await Resource.create({
      title: 'Operating Systems - Process Synchronization & Semaphores Infographic',
      description: 'Visual diagram breaking down Dining Philosophers problem, Producer-Consumer locks, and Mutex implementation in C.',
      fileUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1000',
      fileType: 'image',
      fileName: 'OS_Semaphores_Infographic.png',
      subject: subjects[1]._id,
      topic: 'Process Synchronization',
      tags: ['Semaphores', 'Concurrency', 'OS'],
      uploader: studentAlex._id,
      downloadsCount: 19,
      ratingAverage: 4.7,
      ratingCount: 5,
    });

    console.log('[Seeding Database]: Creating Questions & Answers...');
    const question1 = await Question.create({
      title: 'What is the exact time complexity of building a Binary Heap from an unordered array?',
      body: 'I assumed calling heapify on N elements would be O(N log N) because inserting each element takes log N. But my textbook says Floyd buildHeap algorithm runs in O(N). Can someone explain the mathematical intuition?',
      subject: subjects[0]._id,
      topic: 'Trees & Graphs',
      tags: ['Heaps', 'Time Complexity', 'DSA'],
      author: studentAlex._id,
      upvotes: [studentSarah._id],
      views: 128,
      answersCount: 1,
    });

    const answer1 = await Answer.create({
      question: question1._id,
      author: studentSarah._id,
      body: `The reason buildHeap takes **O(N)** time instead of O(N log N) is because elements at the lower levels of the tree move down a very small distance!

- There are at most ⌈N/2^(h+1)⌉ nodes at height *h*.
- The height of the tree is log N.
- Summing the work: S = ∑ (h * N / 2^(h+1)) for h = 0 to log N.
- Using Taylor series summation, this converges to **2 * N**, which simplifies strictly to **O(N)**!`,
      upvotes: [studentAlex._id],
      isBestAnswer: true,
    });

    question1.bestAnswer = answer1._id;
    await question1.save();

    console.log('[Seeding Database]: Creating Quizzes...');
    await Quiz.create({
      title: 'DSA Fundamentals: Binary Trees & Graphs Quiz',
      description: 'Test your understanding of tree traversals, BST properties, and shortest path algorithms.',
      subject: subjects[0]._id,
      creator: studentSarah._id,
      durationMinutes: 10,
      difficulty: 'medium',
      totalAttempts: 15,
      questions: [
        {
          questionText: 'Which tree traversal yields the nodes of a Binary Search Tree in sorted ascending order?',
          options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
          correctOptionIndex: 1,
          explanation: 'In-order traversal visits (Left, Root, Right), which outputs BST keys in strictly sorted order.',
        },
        {
          questionText: 'What is the worst-case time complexity of searching for an element in an unbalanced Binary Search Tree?',
          options: ['O(1)', 'O(log N)', 'O(N)', 'O(N^2)'],
          correctOptionIndex: 2,
          explanation: 'When a BST degrades into a single linear chain (skewed tree), searching takes O(N) time.',
        },
        {
          questionText: 'Which algorithm is best suited for finding the single-source shortest paths in a weighted graph with non-negative edge weights?',
          options: ['Kruskal Algorithm', 'Dijkstra Algorithm', 'Bellman-Ford Algorithm', 'Floyd-Warshall Algorithm'],
          correctOptionIndex: 1,
          explanation: 'Dijkstra algorithm efficiently computes non-negative weighted shortest paths in O((V + E) log V) time.',
        },
      ],
    });

    await Quiz.create({
      title: 'Node.js & Express REST API Architecture',
      description: 'Quick 5-minute quiz on middleware, JWT headers, and asynchronous event loops in Node.js.',
      subject: subjects[3]._id,
      creator: adminUser._id,
      durationMinutes: 5,
      difficulty: 'easy',
      totalAttempts: 28,
      questions: [
        {
          questionText: 'Where should JWT tokens typically be attached in HTTP headers for protected REST endpoints?',
          options: ['Content-Type: application/jwt', 'Authorization: Bearer <token>', 'Accept-Language: jwt', 'X-Auth-Key: <token>'],
          correctOptionIndex: 1,
          explanation: 'Standard REST conventions mandate passing Bearer authentication in the Authorization header.',
        },
        {
          questionText: 'What Express middleware function signature is required for handling 4 parameters (error-first handler)?',
          options: ['(req, res, next)', '(err, req, res, next)', '(req, res, err)', '(err, next)'],
          correctOptionIndex: 1,
          explanation: 'Express identifies error handling middleware specifically by the 4-parameter signature (err, req, res, next).',
        },
      ],
    });

    console.log('[Seeding Database]: Creating Flashcards...');
    await FlashcardDeck.create({
      title: 'Operating Systems Key Concepts & Terms',
      description: 'Core terms for OS exams: Virtual memory, Page faults, Thrashing, and Deadlock conditions.',
      subject: subjects[1]._id,
      creator: studentAlex._id,
      cards: [
        {
          front: 'What are Coffman’s 4 necessary conditions for Deadlock?',
          back: '1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait',
          hint: 'Think about resource allocation and circular dependencies.',
        },
        {
          front: 'What is Thrashing in Virtual Memory?',
          back: 'A state where the CPU spends more time swapping pages in and out of disk than executing actual instructions.',
          hint: 'Occurs when working set size exceeds total RAM capacity.',
        },
        {
          front: 'What is the purpose of the Translation Lookaside Buffer (TLB)?',
          back: 'A fast hardware cache used by the Memory Management Unit (MMU) to speed up virtual-to-physical address translation.',
          hint: 'Hardware memory cache.',
        },
      ],
    });

    console.log('[Seeding Database]: Creating Study Plan...');
    await StudyPlan.create({
      user: studentAlex._id,
      title: 'Spring Semester Exam Prep',
      tasks: [
        {
          title: 'Complete 3 Graph Theory questions on StudyVerse',
          category: 'Data Structures',
          deadline: new Date(Date.now() + 86400000 * 2),
          priority: 'high',
          isCompleted: true,
        },
        {
          title: 'Attempt Operating Systems Memory Management Quiz',
          category: 'Operating Systems',
          deadline: new Date(Date.now() + 86400000 * 4),
          priority: 'medium',
          isCompleted: false,
        },
        {
          title: 'Review Node.js REST API Authentication Architecture',
          category: 'Web Development',
          deadline: new Date(Date.now() + 86400000 * 6),
          priority: 'low',
          isCompleted: false,
        },
      ],
      completionPercentage: 33,
    });

    console.log('[Database Seeded Successfully!]');
    process.exit(0);
  } catch (error) {
    console.error('Database Seeding Failed:', error);
    process.exit(1);
  }
};

seedData();
