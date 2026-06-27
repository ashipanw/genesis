const express = require('express');
const router = express.Router();
const { listCourses, getCourseBySlug, createCourse, updateCourse, deleteCourse } = require('../controllers/courseController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', listCourses);
router.get('/:slug', getCourseBySlug);
router.post('/', authenticate, requireRole('admin'), createCourse);
router.put('/:id', authenticate, requireRole('admin'), updateCourse);
router.delete('/:id', authenticate, requireRole('admin'), deleteCourse);

module.exports = router;
