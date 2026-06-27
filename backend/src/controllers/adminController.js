const db = require('../db/pool');
const { sendEmail, templates } = require('../services/emailService');

async function listStudents(req, res) {
  const result = await db.query(
    `SELECT id, full_name, email, phone, is_active, created_at FROM users WHERE role = 'student' ORDER BY created_at DESC`
  );
  res.json({ students: result.rows });
}

async function updateStudent(req, res) {
  const { id } = req.params;
  const { full_name, phone, is_active } = req.body;
  const result = await db.query(
    `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone),
     is_active = COALESCE($3, is_active), updated_at = NOW()
     WHERE id = $4 AND role = 'student' RETURNING id, full_name, email, is_active`,
    [full_name, phone, is_active, id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Student not found' });
  res.json({ student: result.rows[0] });
}

async function deleteStudent(req, res) {
  await db.query(`DELETE FROM users WHERE id = $1 AND role = 'student'`, [req.params.id]);
  res.json({ message: 'Student removed' });
}

async function enrollStudent(req, res) {
  const { student_id, course_id } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2) RETURNING *`,
      [student_id, course_id]
    );
    const info = await db.query(
      `SELECT u.email, u.full_name, c.title FROM users u, courses c WHERE u.id = $1 AND c.id = $2`,
      [student_id, course_id]
    );
    if (info.rows.length) {
      const { email, title } = info.rows[0];
      sendEmail({ to: email, userId: student_id, type: 'enrollmentConfirmed', ...templates.enrollmentConfirmed(title) });
    }
    res.status(201).json({ enrollment: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Student already enrolled in this course' });
    res.status(500).json({ error: 'Failed to enroll student' });
  }
}

async function uploadMaterial(req, res) {
  const { course_id, title, file_url, file_type } = req.body;
  const result = await db.query(
    `INSERT INTO materials (course_id, title, file_url, file_type, uploaded_by) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [course_id, title, file_url, file_type, req.user.id]
  );
  res.status(201).json({ material: result.rows[0] });
}

async function createAnnouncement(req, res) {
  const { title, content, audience } = req.body;
  const result = await db.query(
    `INSERT INTO announcements (title, content, audience, created_by) VALUES ($1,$2,$3,$4) RETURNING *`,
    [title, content, audience || 'all', req.user.id]
  );
  res.status(201).json({ announcement: result.rows[0] });
}

async function analytics(req, res) {
  const [students, courses, enrollments, revenue] = await Promise.all([
    db.query(`SELECT COUNT(*) FROM users WHERE role = 'student'`),
    db.query(`SELECT COUNT(*) FROM courses WHERE is_published = true`),
    db.query(`SELECT COUNT(*) FROM enrollments WHERE status = 'active'`),
    db.query(`SELECT COALESCE(SUM(c.price),0) AS total FROM enrollments e JOIN courses c ON c.id = e.course_id`),
  ]);
  res.json({
    total_students: parseInt(students.rows[0].count, 10),
    total_courses: parseInt(courses.rows[0].count, 10),
    active_enrollments: parseInt(enrollments.rows[0].count, 10),
    total_revenue: parseFloat(revenue.rows[0].total),
  });
}

module.exports = {
  listStudents,
  updateStudent,
  deleteStudent,
  enrollStudent,
  uploadMaterial,
  createAnnouncement,
  analytics,
};
