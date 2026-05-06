const express = require('express');
const { protect } = require('../middleware/auth');
const { getDashboard, getActivityData } = require('../controllers/dashboardController');

const router = express.Router();

// All dashboard routes require authentication
router.use(protect);

/**
 * GET /api/dashboard
 * Returns the full stats payload:
 *   totalTasks, completedTasks, overdueTasks, inProgressTasks, todoTasks,
 *   completionRate, tasksByStatus, tasksByPriority, tasksDueThisWeek,
 *   totalProjects, totalUsers (admin only), recentTasks[]
 */
router.get('/', getDashboard);

/**
 * GET /api/dashboard/activity?days=14
 * Returns daily created + completed counts for the last N days (chart data)
 */
router.get('/activity', getActivityData);

module.exports = router;
