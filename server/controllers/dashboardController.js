const mongoose = require('mongoose');
const Task    = require('../models/Task');
const Project = require('../models/Project');
const User    = require('../models/User');
const AppError = require('../utils/AppError');

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/dashboard
 * @access  Private (admin + member — scoped per role)
 * @desc    Returns a single aggregated payload for the dashboard:
 *            - totalTasks, completedTasks, inProgressTasks, todoTasks
 *            - overdueTasks
 *            - totalProjects (admin) or memberProjects (member)
 *            - totalUsers (admin only)
 *            - completionRate (%)
 *            - recentTasks (latest 8, populated)
 *            - tasksByPriority breakdown
 *            - tasksDueThisWeek
 * ─────────────────────────────────────────────────────────────────────────── */
const getDashboard = async (req, res, next) => {
  try {
    const userId  = req.user._id;
    const isAdmin = req.user.role === 'admin';
    const now     = new Date();

    // Scope: admins see all tasks, members see only their assigned tasks
    const taskScope    = isAdmin ? {} : { assignedTo: userId };
    const projectScope = isAdmin ? {} : { members: userId };

    // ── Run all aggregations in parallel ─────────────────────────────────────
    const [
      byStatus,
      byPriority,
      overdueCount,
      dueThisWeek,
      projectCount,
      userCount,
      recentTasks,
    ] = await Promise.all([

      // 1. Task counts grouped by status
      Task.aggregate([
        { $match: taskScope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // 2. Task counts grouped by priority
      Task.aggregate([
        { $match: taskScope },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),

      // 3. Overdue: dueDate < now AND status != done
      Task.countDocuments({
        ...taskScope,
        dueDate: { $lt: now },
        status:  { $ne: 'done' },
      }),

      // 4. Due within the next 7 days (not yet done)
      Task.countDocuments({
        ...taskScope,
        dueDate: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
        status:  { $ne: 'done' },
      }),

      // 5. Project count (scoped)
      Project.countDocuments(projectScope),

      // 6. Total users (admin only, else 0)
      isAdmin ? User.countDocuments() : Promise.resolve(0),

      // 7. Recent 8 tasks (fully populated)
      Task.find(taskScope)
        .populate({ path: 'assignedTo', select: 'name email avatar' })
        .populate({ path: 'project',    select: 'title status' })
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    // ── Shape the byStatus map ────────────────────────────────────────────────
    const statusMap = { todo: 0, 'in-progress': 0, done: 0 };
    byStatus.forEach(({ _id, count }) => { statusMap[_id] = count; });

    const totalTasks      = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const completionRate  = totalTasks > 0
      ? Math.round((statusMap['done'] / totalTasks) * 100)
      : 0;

    // ── Shape the byPriority map ──────────────────────────────────────────────
    const priorityMap = { low: 0, medium: 0, high: 0 };
    byPriority.forEach(({ _id, count }) => { priorityMap[_id] = count; });

    // ── Response ──────────────────────────────────────────────────────────────
    res.json({
      success: true,
      data: {
        // Task counts
        totalTasks,
        todoTasks:        statusMap['todo'],
        inProgressTasks:  statusMap['in-progress'],
        completedTasks:   statusMap['done'],
        overdueTasks:     overdueCount,
        tasksDueThisWeek: dueThisWeek,

        // Completion
        completionRate,

        // Breakdown
        tasksByStatus:   statusMap,
        tasksByPriority: priorityMap,

        // Projects & users
        totalProjects: projectCount,
        totalUsers:    isAdmin ? userCount : undefined,

        // Recent activity
        recentTasks,
      },
    });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/dashboard/activity
 * @access  Private
 * @desc    Returns task creation counts for the last 14 days (chart data)
 * ─────────────────────────────────────────────────────────────────────────── */
const getActivityData = async (req, res, next) => {
  try {
    const isAdmin    = req.user.role === 'admin';
    const taskScope  = isAdmin ? {} : { assignedTo: req.user._id };
    const days       = parseInt(req.query.days, 10) || 14;
    const since      = new Date();
    since.setDate(since.getDate() - days);

    const raw = await Task.aggregate([
      {
        $match: {
          ...taskScope,
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          created:   { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in missing days with 0s
    const dataMap = Object.fromEntries(raw.map((r) => [r._id, r]));
    const result  = [];
    for (let i = days - 1; i >= 0; i--) {
      const d   = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({
        date:      key,
        created:   dataMap[key]?.created   || 0,
        completed: dataMap[key]?.completed || 0,
      });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard, getActivityData };
