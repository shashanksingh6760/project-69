const Task     = require('../models/Task');
const User     = require('../models/User');
const Project  = require('../models/Project');
const AppError = require('../utils/AppError');

/* ── Standard populate spec ──────────────────────────────────────────────── */
const POPULATE = [
  { path: 'assignedTo', select: 'name email avatar role' },
  { path: 'createdBy',  select: 'name email' },
  { path: 'project',    select: 'title status' },
];

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/tasks
 * @access  Private
 * @desc    Admin → all tasks (filterable).
 *          Member → only their assigned tasks.
 *          Query params: ?status=todo|in-progress|done
 *                        ?priority=low|medium|high
 *                        ?projectId=<id>
 *                        ?assignedTo=<userId>   (admin only)
 *                        ?overdue=true
 *                        ?search=<term>
 * ─────────────────────────────────────────────────────────────────────────── */
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, projectId, assignedTo, overdue, search } = req.query;

    // Base access filter
    const filter = req.user.role === 'admin' ? {} : { assignedTo: req.user._id };

    if (status)     filter.status   = status;
    if (priority)   filter.priority = priority;
    if (projectId)  filter.project  = projectId;

    // Admin can filter by specific assignee
    if (assignedTo && req.user.role === 'admin') filter.assignedTo = assignedTo;

    // Overdue: dueDate in the past, status not done
    if (overdue === 'true') {
      filter.dueDate = { $lt: new Date() };
      filter.status  = { $ne: 'done' };
    }

    // Full-text search on title and description
    if (search) {
      filter.$or = [
        { title:       { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const tasks = await Task.find(filter)
      .populate(POPULATE)
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({ success: true, count: tasks.length, tasks });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/tasks/:id
 * @access  Private — member can only view their assigned tasks
 * ─────────────────────────────────────────────────────────────────────────── */
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate(POPULATE);

    if (!task) return next(new AppError('Task not found', 404));

    if (
      req.user.role !== 'admin' &&
      task.assignedTo?._id.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('Not authorised to view this task', 403));
    }

    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   POST /api/tasks
 * @access  Admin only
 * @body    { title, description?, status?, priority?, dueDate?,
 *            assignedTo?, projectId? }
 * ─────────────────────────────────────────────────────────────────────────── */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assignedTo, projectId } = req.body;

    // Validate assignedTo user exists
    if (assignedTo) {
      const userExists = await User.exists({ _id: assignedTo });
      if (!userExists) return next(new AppError('Assigned user not found', 404));
    }

    // Validate projectId exists; also accept 'project' field name
    const projectRef = projectId || req.body.project;
    if (projectRef) {
      const projectExists = await Project.exists({ _id: projectRef });
      if (!projectExists) return next(new AppError('Project not found', 404));
    }

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate: dueDate || undefined,
      assignedTo: assignedTo || undefined,
      project:    projectRef || undefined,
      createdBy:  req.user._id,
    });

    const populated = await task.populate(POPULATE);
    res.status(201).json({ success: true, task: populated });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PUT /api/tasks/:id
 * @access  Admin → any field | Member → status only (own tasks)
 * ─────────────────────────────────────────────────────────────────────────── */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return next(new AppError('Task not found', 404));

    if (req.user.role === 'admin') {
      // Admin: validate references before applying
      const { assignedTo, projectId, project: projectField } = req.body;

      if (assignedTo) {
        const exists = await User.exists({ _id: assignedTo });
        if (!exists) return next(new AppError('Assigned user not found', 404));
      }

      const projectRef = projectId || projectField;
      if (projectRef) {
        const exists = await Project.exists({ _id: projectRef });
        if (!exists) return next(new AppError('Project not found', 404));
        req.body.project = projectRef;
      }

      // Apply all allowed fields
      const allowed = ['title', 'description', 'status', 'priority', 'dueDate', 'assignedTo', 'project'];
      allowed.forEach((key) => {
        if (req.body[key] !== undefined) task[key] = req.body[key];
      });

    } else {
      // Member: can only update status of their own task
      if (task.assignedTo?.toString() !== req.user._id.toString()) {
        return next(new AppError('Not authorised to update this task', 403));
      }
      if (!req.body.status) return next(new AppError('Members can only update task status', 400));
      task.status = req.body.status;
    }

    await task.save();
    await task.populate(POPULATE);
    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PATCH /api/tasks/:id/assign
 * @access  Admin only
 * @body    { userId }  — dedicated assign endpoint
 * ─────────────────────────────────────────────────────────────────────────── */
const assignTask = async (req, res, next) => {
  try {
    const { userId } = req.body;

    // Allow unassigning by passing null
    if (userId) {
      const exists = await User.exists({ _id: userId });
      if (!exists) return next(new AppError('User not found', 404));
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { assignedTo: userId || null },
      { new: true }
    ).populate(POPULATE);

    if (!task) return next(new AppError('Task not found', 404));

    res.json({
      success: true,
      message: userId ? `Task assigned to ${task.assignedTo?.name}` : 'Task unassigned',
      task,
    });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PATCH /api/tasks/:id/status
 * @access  Private — both admin and assigned member
 * @body    { status: 'todo' | 'in-progress' | 'done' }
 * ─────────────────────────────────────────────────────────────────────────── */
const updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return next(new AppError('status is required', 400));

    const task = await Task.findById(req.params.id);
    if (!task) return next(new AppError('Task not found', 404));

    // Members can only update their own tasks
    if (
      req.user.role !== 'admin' &&
      task.assignedTo?.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('Not authorised to update this task', 403));
    }

    task.status = status;
    await task.save();
    await task.populate(POPULATE);

    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   DELETE /api/tasks/:id
 * @access  Admin only
 * ─────────────────────────────────────────────────────────────────────────── */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return next(new AppError('Task not found', 404));
    res.json({ success: true, message: `Task "${task.title}" deleted` });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/tasks/stats
 * @access  Admin only
 * @desc    Returns aggregate counts: total, by status, by priority, overdue
 * ─────────────────────────────────────────────────────────────────────────── */
const getTaskStats = async (req, res, next) => {
  try {
    const [byStatus, byPriority, overdue] = await Promise.all([
      Task.aggregate([{ $group: { _id: '$status',   count: { $sum: 1 } } }]),
      Task.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Task.countDocuments({ dueDate: { $lt: new Date() }, status: { $ne: 'done' } }),
    ]);

    const total = byStatus.reduce((acc, s) => acc + s.count, 0);

    res.json({
      success: true,
      stats: {
        total,
        overdue,
        byStatus:   Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
        byPriority: Object.fromEntries(byPriority.map((s) => [s._id, s.count])),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  assignTask,
  updateStatus,
  deleteTask,
  getTaskStats,
};
