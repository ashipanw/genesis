const db = require('../db/pool');

// ---------- ADMIN: create/manage tests & questions ----------

async function createTest(req, res) {
  const { course_id, title, description, duration_minutes, passing_marks, is_published } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const result = await db.query(
    `INSERT INTO tests (course_id, title, description, duration_minutes, passing_marks, is_published, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [course_id || null, title, description, duration_minutes || 30, passing_marks || 0, is_published ?? false, req.user.id]
  );
  res.status(201).json({ test: result.rows[0] });
}

async function addQuestion(req, res) {
  const { test_id } = req.params;
  const { question_text, option_a, option_b, option_c, option_d, correct_option, marks, order_index } = req.body;
  if (!question_text || !option_a || !option_b || !correct_option) {
    return res.status(400).json({ error: 'question_text, option_a, option_b and correct_option are required' });
  }
  const question = await db.query(
    `INSERT INTO test_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks, order_index)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [test_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks || 1, order_index || 0]
  );
  await db.query(
    `UPDATE tests SET total_marks = (SELECT COALESCE(SUM(marks),0) FROM test_questions WHERE test_id = $1) WHERE id = $1`,
    [test_id]
  );
  res.status(201).json({ question: question.rows[0] });
}

async function listTestsAdmin(req, res) {
  const result = await db.query(
    `SELECT t.*, c.title AS course_title,
       (SELECT COUNT(*) FROM test_questions WHERE test_id = t.id) AS question_count
     FROM tests t LEFT JOIN courses c ON c.id = t.course_id
     ORDER BY t.created_at DESC`
  );
  res.json({ tests: result.rows });
}

async function deleteTest(req, res) {
  await db.query('DELETE FROM tests WHERE id = $1', [req.params.id]);
  res.json({ message: 'Test deleted' });
}

// ---------- STUDENT: take tests ----------

async function listAvailableTests(req, res) {
  // Tests for courses the student is enrolled in, published only
  const result = await db.query(
    `SELECT DISTINCT t.id, t.title, t.description, t.duration_minutes, t.total_marks, t.passing_marks,
            c.title AS course_title,
            (SELECT status FROM test_attempts WHERE test_id = t.id AND student_id = $1) AS attempt_status
     FROM tests t
     JOIN courses c ON c.id = t.course_id
     JOIN enrollments e ON e.course_id = c.id
     WHERE e.student_id = $1 AND t.is_published = true
     ORDER BY t.created_at DESC`,
    [req.user.id]
  );
  res.json({ tests: result.rows });
}

async function startTest(req, res) {
  const { test_id } = req.params;

  const test = await db.query('SELECT * FROM tests WHERE id = $1 AND is_published = true', [test_id]);
  if (!test.rows.length) return res.status(404).json({ error: 'Test not found' });

  const existing = await db.query(
    'SELECT * FROM test_attempts WHERE test_id = $1 AND student_id = $2',
    [test_id, req.user.id]
  );
  if (existing.rows.length) {
    if (existing.rows[0].status === 'submitted') {
      return res.status(409).json({ error: 'You have already submitted this test', attempt: existing.rows[0] });
    }
    // resume in-progress attempt
    const questions = await db.query(
      `SELECT id, question_text, option_a, option_b, option_c, option_d, marks, order_index
       FROM test_questions WHERE test_id = $1 ORDER BY order_index`,
      [test_id]
    );
    return res.json({ attempt: existing.rows[0], test: test.rows[0], questions: questions.rows });
  }

  const attempt = await db.query(
    `INSERT INTO test_attempts (test_id, student_id) VALUES ($1,$2) RETURNING *`,
    [test_id, req.user.id]
  );
  const questions = await db.query(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, marks, order_index
     FROM test_questions WHERE test_id = $1 ORDER BY order_index`,
    [test_id]
  );
  res.status(201).json({ attempt: attempt.rows[0], test: test.rows[0], questions: questions.rows });
}

async function submitTest(req, res) {
  const { attempt_id } = req.params;
  const { answers } = req.body; // [{ question_id, selected_option }]

  const attempt = await db.query(
    'SELECT * FROM test_attempts WHERE id = $1 AND student_id = $2',
    [attempt_id, req.user.id]
  );
  if (!attempt.rows.length) return res.status(404).json({ error: 'Attempt not found' });
  if (attempt.rows[0].status === 'submitted') {
    return res.status(409).json({ error: 'Test already submitted' });
  }

  const questions = await db.query('SELECT * FROM test_questions WHERE test_id = $1', [attempt.rows[0].test_id]);
  const questionMap = Object.fromEntries(questions.rows.map((q) => [q.id, q]));

  let score = 0;
  for (const ans of answers || []) {
    const q = questionMap[ans.question_id];
    if (!q) continue;
    const isCorrect = q.correct_option === ans.selected_option;
    if (isCorrect) score += q.marks;
    await db.query(
      `INSERT INTO test_answers (attempt_id, question_id, selected_option, is_correct)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (attempt_id, question_id) DO UPDATE SET selected_option = $3, is_correct = $4`,
      [attempt_id, ans.question_id, ans.selected_option, isCorrect]
    );
  }

  const updated = await db.query(
    `UPDATE test_attempts SET status = 'submitted', submitted_at = NOW(), score = $1 WHERE id = $2 RETURNING *`,
    [score, attempt_id]
  );

  res.json({ attempt: updated.rows[0], total_marks: questions.rows.reduce((s, q) => s + q.marks, 0) });
}

async function myResults(req, res) {
  const result = await db.query(
    `SELECT ta.id, ta.score, ta.status, ta.submitted_at, t.title, t.total_marks, t.passing_marks
     FROM test_attempts ta JOIN tests t ON t.id = ta.test_id
     WHERE ta.student_id = $1 ORDER BY ta.started_at DESC`,
    [req.user.id]
  );
  res.json({ results: result.rows });
}

module.exports = {
  createTest,
  addQuestion,
  listTestsAdmin,
  deleteTest,
  listAvailableTests,
  startTest,
  submitTest,
  myResults,
};
