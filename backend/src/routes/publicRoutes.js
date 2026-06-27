const express = require('express');
const router = express.Router();
const {
  listTestimonials, listFaculty, listBlogPosts, getBlogPost,
  listAnnouncements, submitContactForm,
} = require('../controllers/publicController');

router.get('/testimonials', listTestimonials);
router.get('/faculty', listFaculty);
router.get('/blog', listBlogPosts);
router.get('/blog/:slug', getBlogPost);
router.get('/announcements', listAnnouncements);
router.post('/contact', submitContactForm);

module.exports = router;
