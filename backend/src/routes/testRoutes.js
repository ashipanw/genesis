const express = require('express');
const router = express.Router();
const {
  createTest, addQuestion, listTestsAdmin, deleteTest,
  listAvailableTests, startTest, submitTest, myResults,
} = require('../controllers/testController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

// Student endpoints
router.get('/available', requireRole('student'), listAvailableTests);
router.post('/:test_id/start', requireRole('student'), startTest);
router.post('/attempts/:attempt_id/submit', requireRole('student'), submitTest);
router.get('/my-results', requireRole('student'), myResults);

// Admin endpoints
router.get('/', requireRole('admin'), listTestsAdmin);
router.post('/', requireRole('admin'), createTest);
router.post('/:test_id/questions', requireRole('admin'), addQuestion);
router.delete('/:id', requireRole('admin'), deleteTest);

module.exports = router;
