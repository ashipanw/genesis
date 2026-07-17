const express = require('express');
const router = express.Router();
const { myCourses, myMaterials, updateProfile } = require('../controllers/studentController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('student'));
router.get('/courses', myCourses);
router.get('/materials', myMaterials);
router.put('/profile', updateProfile);

module.exports = router;
