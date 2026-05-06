const express = require('express');
const { body, param, query } = require('express-validator');
const { protect }      = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  assignTask,
  updateStatus,
  deleteTask,
  getTaskStats,
} = require('../controllers/taskController');

const router = express.Router();

// All task routes require authentication
router.use(protect);

/* ── Validation helpers ───────────────────────────────────────────────────── */

const validateCreate = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3, max: 150 }).withMessage('Title must be 3–150 characters'),
  body('description')
    .optional()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('status')
    .optional()
    .isIn(['todo', 'in-progress', 'done']).withMessage('Invalid status'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('dueDate')
    .optional()
    .isISO8601().withMessage('dueDate must be a valid ISO date'),
  body('assignedTo')
    .optional()
    .isMongoId().withMessage('assignedTo must be a valid user ID'),
  body('projectId')
    .optional()
    .isMongoId().withMessage('projectId must be a valid project ID'),
];

const validateUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 }).withMessage('Title must be 3–150 characters'),
  body('description')
    .optional()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('status')
    .optional()
    .isIn(['todo', 'in-progress', 'done']).withMessage('Invalid status'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('dueDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('dueDate must be a valid ISO date'),
  body('assignedTo')
    .optional({ nullable: true })
    .isMongoId().withMessage('assignedTo must be a valid user ID'),
  body('projectId')
    .optional({ nullable: true })
    .isMongoId().withMessage('projectId must be a valid project ID'),
];

const validateStatus = [
  body('status')
    .notEmpty().withMessage('status is required')
    .isIn(['todo', 'in-progress', 'done']).withMessage('Status must be todo, in-progress, or done'),
];

const validateAssign = [
  body('userId')
    .notEmpty().withMessage('userId is required')
    .isMongoId().withMessage('userId must be a valid user ID'),
];

const validateMongoId = [
  param('id').isMongoId().withMessage('Invalid task ID'),
];

/* ── Routes ───────────────────────────────────────────────────────────────── */

/**
 * GET  /api/tasks           → List tasks
 *   Query: ?status= ?priority= ?projectId= ?assignedTo= ?overdue=true ?search=
 *
 * POST /api/tasks           → Create task (admin only)
 */
router.route('/')
  .get(getTasks)
  .post(requireAdmin, validateCreate, createTask);

/**
 * GET  /api/tasks/stats     → Aggregate stats (admin only)
 * Must be declared BEFORE /:id to avoid 'stats' matching as a Mongo ID
 */
router.get('/stats', requireAdmin, getTaskStats);

/**
 * GET    /api/tasks/:id     → Get single task
 * PUT    /api/tasks/:id     → Full update (admin = all fields, member = status)
 * DELETE /api/tasks/:id     → Delete task (admin only)
 */
router.route('/:id')
  .get(validateMongoId, getTaskById)
  .put(validateMongoId, validateUpdate, updateTask)
  .delete(requireAdmin, validateMongoId, deleteTask);

/**
 * PATCH /api/tasks/:id/assign  → Assign/unassign task to a user (admin only)
 * PATCH /api/tasks/:id/status  → Update only status (admin + assigned member)
 */
router.patch('/:id/assign', requireAdmin, validateMongoId, validateAssign, assignTask);
router.patch('/:id/status', validateMongoId, validateStatus, updateStatus);

module.exports = router;
