const express = require('express');
const { protect }      = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require('../controllers/userController');

const router = express.Router();

// All user management routes — admin only
router.use(protect, requireAdmin);

router.route('/').get(getUsers);
router.route('/:id').get(getUserById).put(updateUser).delete(deleteUser);

module.exports = router;
