const mongoose = require('mongoose');
const Project  = require('../models/Project');
const User     = require('../models/User');
const AppError = require('../utils/AppError');

/* ────────────────────────────────────────────────────────────────────────────
 * Helpers
 * ─────────────────────────────────────────────────────────────────────────── */

/** Standard populate spec used across all project queries */
const POPULATE = [
  { path: 'members',   select: 'name email avatar role' },
  { path: 'createdBy', select: 'name email' },
];

/**
 * Aggregation pipeline that adds a `taskCount` field to each project.
 * Returns an object keyed by projectId → count.
 */
const getTaskCounts = async (projectIds) => {
  const Task = require('../models/Task');
  const rows = await Task.aggregate([
    { $match: { project: { $in: projectIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
    { $group: { _id: '$project', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id.toString(), r.count]));
};

/** Attach task counts to a projects array */
const withTaskCounts = async (projects) => {
  if (!projects.length) return projects;
  const counts = await getTaskCounts(projects.map((p) => p._id));
  return projects.map((p) => ({
    ...p.toObject(),
    taskCount: counts[p._id.toString()] || 0,
  }));
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/projects
 * @access  Private
 * @desc    Admin → all projects.  Member → only projects they belong to.
 *          Supports ?status=active|archived|completed and ?search=<term>
 * ─────────────────────────────────────────────────────────────────────────── */
const getProjects = async (req, res, next) => {
  try {
    const { status, search } = req.query;

    // Base filter: admins see everything; members see only their projects
    const filter =
      req.user.role === 'admin'
        ? {}
        : { members: req.user._id };

    // Optional status filter
    if (status && ['active', 'archived', 'completed'].includes(status)) {
      filter.status = status;
    }

    // Optional full-text search on title / description
    if (search) {
      filter.$or = [
        { title:       { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const projects = await Project.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 });

    const enriched = await withTaskCounts(projects);

    res.json({ success: true, count: enriched.length, projects: enriched });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/projects/my
 * @access  Private
 * @desc    Returns ONLY projects the current user is a member of
 *          (useful for members; also works for admins scoped to their own work)
 * ─────────────────────────────────────────────────────────────────────────── */
const getUserProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ members: req.user._id })
      .populate(POPULATE)
      .sort({ createdAt: -1 });

    const enriched = await withTaskCounts(projects);

    res.json({ success: true, count: enriched.length, projects: enriched });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   GET /api/projects/:id
 * @access  Private
 * @desc    Get single project. Members can only view projects they belong to.
 * ─────────────────────────────────────────────────────────────────────────── */
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate(POPULATE);

    if (!project) return next(new AppError('Project not found', 404));

    // Members can only see projects they are part of
    if (
      req.user.role !== 'admin' &&
      !project.members.some((m) => m._id.toString() === req.user._id.toString())
    ) {
      return next(new AppError('You do not have access to this project', 403));
    }

    const [enriched] = await withTaskCounts([project]);
    res.json({ success: true, project: enriched });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   POST /api/projects
 * @access  Admin only
 * @body    { title, description?, members?[], status? }
 * ─────────────────────────────────────────────────────────────────────────── */
const createProject = async (req, res, next) => {
  try {
    const { title, description, members, status } = req.body;

    if (!title?.trim()) return next(new AppError('Project title is required', 400));

    // Validate provided member IDs exist
    if (members?.length) {
      const found = await User.countDocuments({ _id: { $in: members } });
      if (found !== members.length)
        return next(new AppError('One or more member IDs are invalid', 400));
    }

    const project = await Project.create({
      title,
      description,
      status,
      members: members || [],
      createdBy: req.user._id,
      // Pre-save hook will add createdBy to members automatically
    });

    const populated = await project.populate(POPULATE);
    res.status(201).json({ success: true, project: populated });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PUT /api/projects/:id
 * @access  Admin only
 * @body    { title?, description?, status? }
 * ─────────────────────────────────────────────────────────────────────────── */
const updateProject = async (req, res, next) => {
  try {
    // Only allow safe fields to be updated through this endpoint
    const { title, description, status } = req.body;
    const updates = {};
    if (title       !== undefined) updates.title       = title;
    if (description !== undefined) updates.description = description;
    if (status      !== undefined) updates.status      = status;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate(POPULATE);

    if (!project) return next(new AppError('Project not found', 404));

    res.json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   DELETE /api/projects/:id
 * @access  Admin only
 * ─────────────────────────────────────────────────────────────────────────── */
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return next(new AppError('Project not found', 404));

    res.json({ success: true, message: `Project "${project.title}" deleted` });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PATCH /api/projects/:id/members
 * @access  Admin only
 * @body    { userId }
 * @desc    Add a single member. $addToSet prevents duplicate entries.
 * ─────────────────────────────────────────────────────────────────────────── */
const addMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) return next(new AppError('userId is required', 400));

    // Verify the user exists
    const userExists = await User.exists({ _id: userId });
    if (!userExists) return next(new AppError('User not found', 404));

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: userId } },
      { new: true }
    ).populate(POPULATE);

    if (!project) return next(new AppError('Project not found', 404));

    res.json({ success: true, message: 'Member added', project });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PATCH /api/projects/:id/members/remove
 * @access  Admin only
 * @body    { userId }
 * @desc    Remove a member. Prevents removing the project creator.
 * ─────────────────────────────────────────────────────────────────────────── */
const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) return next(new AppError('userId is required', 400));

    const project = await Project.findById(req.params.id);
    if (!project) return next(new AppError('Project not found', 404));

    // Prevent removing the creator from the project
    if (project.createdBy.toString() === userId.toString()) {
      return next(new AppError('Cannot remove the project creator from members', 400));
    }

    const updated = await Project.findByIdAndUpdate(
      req.params.id,
      { $pull: { members: userId } },
      { new: true }
    ).populate(POPULATE);

    res.json({ success: true, message: 'Member removed', project: updated });
  } catch (err) {
    next(err);
  }
};

/* ────────────────────────────────────────────────────────────────────────────
 * @route   PATCH /api/projects/:id/members/bulk
 * @access  Admin only
 * @body    { add?: userId[], remove?: userId[] }
 * @desc    Batch add/remove multiple members in one request
 * ─────────────────────────────────────────────────────────────────────────── */
const bulkUpdateMembers = async (req, res, next) => {
  try {
    const { add = [], remove = [] } = req.body;

    if (!add.length && !remove.length)
      return next(new AppError('Provide at least one userId in add or remove', 400));

    const project = await Project.findById(req.params.id);
    if (!project) return next(new AppError('Project not found', 404));

    // Build atomic update
    const update = {};
    if (add.length)    update.$addToSet = { members: { $each: add } };
    if (remove.length) update.$pull     = { members: { $in:  remove } };

    const updated = await Project.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate(POPULATE);

    res.json({ success: true, message: 'Members updated', project: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProjects,
  getUserProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  bulkUpdateMembers,
};
