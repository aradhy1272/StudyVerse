import User from '../models/User.js';

export const getLeaderboard = async (req, res) => {
  const globalLeaderboard = await User.find({ status: 'active' })
    .select('name avatar role totalXP streak badges')
    .populate('badges', 'name icon')
    .sort({ totalXP: -1 })
    .limit(50);

  // Determine current user rank
  const currentUserRankIndex = globalLeaderboard.findIndex(
    (u) => u._id.toString() === req.user._id.toString()
  );

  const currentRank = currentUserRankIndex >= 0 ? currentUserRankIndex + 1 : '50+';

  res.json({
    leaderboard: globalLeaderboard,
    userRank: currentRank,
    userTotalXP: req.user.totalXP,
  });
};
