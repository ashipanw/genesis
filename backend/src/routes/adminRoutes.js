const express = require('express');
const router = express.Router();
const {
  listStudents, updateStudent, deleteStudent, enrollStudent,
  uploadMaterial, createAnnouncement, analytics,
  listTestimonialsAdmin, createTestimonial, updateTestimonial, deleteTestimonial,
} = require('../controllers/adminController');
const { handleUpload } = require('../controllers/uploadController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));
router.get('/students', listStudents);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);
router.post('/enrollments', enrollStudent);
router.post('/materials', uploadMaterial);
router.post('/announcements', createAnnouncement);
router.get('/analytics', analytics);

// Homepage success stories (carousel content)
router.get('/testimonials', listTestimonialsAdmin);
router.post('/testimonials', createTestimonial);
router.put('/testimonials/:id', updateTestimonial);
router.delete('/testimonials/:id', deleteTestimonial);

// Image upload (used by the story/testimonial form for the photo)
router.post('/upload', handleUpload);

module.exports = router;
