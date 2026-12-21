import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;

  if (!userId || !teamId || !type || minutes === undefined) {
    throw Object.assign(new Error('Missing required fields'), { status: 400 });
  }

  if (typeof userId !== 'string' || typeof teamId !== 'string' || typeof type !== 'string' || typeof minutes !== 'number') {
    throw Object.assign(new Error('Invalid field types'), { status: 400 });
  }

  if (!userId.match(/^[0-9a-f]{24}$/i)) {
    throw Object.assign(new Error('Invalid userId format'), { status: 400 });
  }

  if (!teamId.match(/^[0-9a-f]{24}$/i)) {
    throw Object.assign(new Error('Invalid teamId format'), { status: 400 });
  }

  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 400 });
  }

  const team = await Team.findById(teamId);
  if (!team) {
    throw Object.assign(new Error('Team not found'), { status: 400 });
  }

  const points = Math.round(minutes * 1.0);

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points,
    occurredAt: new Date(),
  });

  return activity.toJSON();
}

export async function listTeams() {
  const teams = await Team.find().populate('members').lean();
  return teams.map(team => ({
    ...team,
    members: (team.members as any[]).map(member => typeof member === 'string' ? member : member._id.toString()),
  }));
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid input'), { status: 400 });
  }

  const { name, mascot, members } = input as Record<string, unknown>;

  if (!name || typeof name !== 'string') {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }

  const team = await Team.create({
    name,
    mascot: mascot ?? '',
    members: members ?? [],
  });

  return team.toJSON();
}

export async function getLeaderboard() {
  const teamPoints = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $sort: { totalPoints: -1 },
    },
  ]);

  const teams = await Team.find({ _id: { $in: teamPoints.map(tp => tp._id) } }).lean();
  const teamMap = new Map(teams.map(t => [t._id.toString(), t.name]));

  return teamPoints.map((tp, index) => ({
    teamName: teamMap.get(tp._id.toString()),
    totalPoints: tp.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const decodedEmail = decodeURIComponent(userEmail);
  
  const user = await User.findOne({ email: decodedEmail });
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  
  const workouts = await Workout.find().lean();
  
  const recentActivityTypes = new Set(recentActivities.map(a => a.type));
  
  const scored = workouts.map(workout => {
    let score = 0;
    let reason = '';
    
    if (workout.focus === user.fitnessGoal) {
      score += 10;
      reason = `Matches your ${user.fitnessGoal} goal`;
    }
    
    if (recentActivityTypes.has(workout.focus)) {
      score += 5;
      if (reason) reason += ' and matches your recent activity';
      else reason = `Matches your recent ${Array.from(recentActivityTypes)[0]} activity`;
    }
    
    return { ...workout, reason, score };
  });
  
  return scored
    .sort((a, b) => b.score - a.score)
    .map(({ score, ...workout }) => workout);
}

export { User };
