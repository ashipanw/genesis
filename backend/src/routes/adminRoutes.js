const express = require('express');
const router = express.Router();
const {
  listStudents, updateStudent, deleteStudent, enrollStudent,
  uploadMaterial, createAnnouncement, analytics,
  listTestimonialsAdmin, createTestimonial, updateTestimonial, deleteTestimonial,
  listCurrentAffairsAdmin, createCurrentAffair, updateCurrentAffair, deleteCurrentAffair,
  listToppersAdmin, createTopper, updateTopper, deleteTopper,
  listResourcesAdmin, createResource, updateResource, deleteResource,
  listEventsAdmin, createEvent, updateEvent, deleteEvent,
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

// Current affairs (homepage + listing page)
router.get('/current-affairs', listCurrentAffairsAdmin);
router.post('/current-affairs', createCurrentAffair);
router.put('/current-affairs/:id', updateCurrentAffair);
router.delete('/current-affairs/:id', deleteCurrentAffair);

// Toppers / results
router.get('/toppers', listToppersAdmin);
router.post('/toppers', createTopper);
router.put('/toppers/:id', updateTopper);
router.delete('/toppers/:id', deleteTopper);

// Resources
router.get('/resources', listResourcesAdmin);
router.post('/resources', createResource);
router.put('/resources/:id', updateResource);
router.delete('/resources/:id', deleteResource);

// Events
router.get('/events', listEventsAdmin);
router.post('/events', createEvent);
router.put('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);

// Image upload (used by story/topper/news forms for photos)
router.post('/upload', handleUpload);

module.exports = router;
