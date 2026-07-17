const express = require('express');
const router = express.Router();
const {
  listTestimonials, listFaculty, listBlogPosts, getBlogPost,
  listAnnouncements, submitContactForm,
  listCurrentAffairs, getCurrentAffairBySlug,
  listToppers, listResources, trackResourceDownload, listEvents,
} = require('../controllers/publicController');

router.get('/testimonials', listTestimonials);
router.get('/faculty', listFaculty);
router.get('/blog', listBlogPosts);
router.get('/blog/:slug', getBlogPost);
router.get('/announcements', listAnnouncements);
router.post('/contact', submitContactForm);

router.get('/current-affairs', listCurrentAffairs);
router.get('/current-affairs/:slug', getCurrentAffairBySlug);
router.get('/toppers', listToppers);
router.get('/resources', listResources);
router.post('/resources/:id/download', trackResourceDownload);
router.get('/events', listEvents);

module.exports = router;
