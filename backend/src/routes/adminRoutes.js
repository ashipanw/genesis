const express = require('express');
const router = express.Router();
const {
  listStudents, updateStudent, deleteStudent, enrollStudent,
  uploadMaterial, createAnnouncement, analytics,
} = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));
router.get('/students', listStudents);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);
router.post('/enrollments', enrollStudent);
router.post('/materials', uploadMaterial);
router.post('/announcements', createAnnouncement);
router.get('/analytics', analytics);

module.exports = router;
