import User from '../models/User.js';
import UserXP from '../models/UserXP.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';

export const awardXP = async (userId, amount, source, description, io = null) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    user.totalXP += amount;
    await user.save();

    await UserXP.create({
      user: userId,
      amount,
      source,
      description,
    });

    // Check Badge Unlocks
    await checkAndAwardBadges(user, io);

    if (io) {
      io.to(userId.toString()).emit('xp_earned', { amount, source, totalXP: user.totalXP });
    }

    return user.totalXP;
  } catch (error) {
    console.error('Error awarding XP:', error);
  }
};

const checkAndAwardBadges = async (user, io = null) => {
  try {
    const badges = await Badge.find({});
    const newBadges = [];

    for (const badge of badges) {
      if (user.badges.includes(badge._id)) continue;

      let eligible = false;
      if (badge.requirementType === 'totalXP' && user.totalXP >= badge.thresholdValue) {
        eligible = true;
      } else if (badge.requirementType === 'streak' && user.streak >= badge.thresholdValue) {
        eligible = true;
      }

      if (eligible) {
        user.badges.push(badge._id);
        newBadges.push(badge);

        await Notification.create({
          recipient: user._id,
          type: 'badge_earned',
          title: 'New Badge Unlocked! 🏆',
          message: `Congratulations! You unlocked the "${badge.name}" badge.`,
          link: '/profile',
        });

        if (io) {
          io.to(user._id.toString()).emit('badge_earned', { badge });
        }
      }
    }

    if (newBadges.length > 0) {
      await user.save();
    }
  } catch (error) {
    console.error('Error checking badges:', error);
  }
};
