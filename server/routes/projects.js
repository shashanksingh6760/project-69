const express = require('express');
const { body, param } = require('express-validator');
const { protect }      = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const {
  getProjects,
  getUserProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  bulkUpdateMembers,
} = require('../controllers/projectController');

const router = express.Router();

// All project routes require authentication
router.use(protect);

// ── Validation chains ─────────────────────────────────────────────────────────

const validateCreate = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('status')
    .optional()
    .isIn(['active', 'archived', 'completed']).withMessage('Invalid status'),
  body('members')
    .optional()
    .isArray().withMessage('members must be an array'),
  body('members.*')
    .optional()
    .isMongoId().withMessage('Each member must be a valid user ID'),
];

const validateUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('status')
    .optional()
    .isIn(['active', 'archived', 'completed']).withMessage('Invalid status'),
];

const validateUserId = [
  body('userId')
    .notEmpty().withMessage('userId is required')
    .isMongoId().withMessage('userId must be a valid MongoDB ObjectId'),
];

const validateBulk = [
  body('add').optional().isArray().withMessage('add must be an array'),
  body('add.*').optional().isMongoId().withMessage('Each add ID must be a valid user ID'),
  body('remove').optional().isArray().withMessage('remove must be an array'),
  body('remove.*').optional().isMongoId().withMessage('Each remove ID must be a valid user ID'),
];

const validateMongoId = [
  param('id').isMongoId().withMessage('Invalid project ID'),
];

// ── Routes ────────────────────────────────────────────────────────────────────

/**
 * GET  /api/projects        → All projects (admin=all, member=own)
 *                             Supports ?status=active&search=keyword
 * POST /api/projects        → Create project (admin only)
 */
router.route('/')
  .get(getProjects)
  .post(requireAdmin, validateCreate, createProject);

/**
 * GET /api/projects/my  → Projects the current user is a member of
 *                         Works for both admin and member roles
 * Must come BEFORE /:id to avoid 'my' being treated as a Mongo ID
 */
router.get('/my', getUserProjects);

/**
 * GET    /api/projects/:id  → Single project (members: own only; admin: any)
 * PUT    /api/projects/:id  → Update title/description/status (admin only)
 * DELETE /api/projects/:id  → Delete project (admin only)
 */
router.route('/:id')
  .get(validateMongoId, getProjectById)
  .put(requireAdmin, validateMongoId, validateUpdate, updateProject)
  .delete(requireAdmin, validateMongoId, deleteProject);

/**
 * PATCH /api/projects/:id/members        → Add single member  (admin only)
 * PATCH /api/projects/:id/members/remove → Remove single member (admin only)
 * PATCH /api/projects/:id/members/bulk   → Batch add + remove  (admin only)
 */
router.patch('/:id/members',        requireAdmin, validateMongoId, validateUserId, addMember);
router.patch('/:id/members/remove', requireAdmin, validateMongoId, validateUserId, removeMember);
router.patch('/:id/members/bulk',   requireAdmin, validateMongoId, validateBulk, bulkUpdateMembers);

module.exports = router;
