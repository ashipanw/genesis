const db = require('../db/pool');

async function myCourses(req, res) {
  try {
    const result = await db.query(
      `SELECT c.id, c.title, c.slug, c.thumbnail_url, c.duration_weeks, e.status, e.enrolled_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1
       ORDER BY e.enrolled_at DESC`,
      [req.user.id]
    );
    res.json({ courses: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch enrolled courses' });
  }
}

async function myMaterials(req, res) {
  try {
    const result = await db.query(
      `SELECT m.id, m.title, m.file_url, m.file_type, m.created_at, c.title AS course_title
       FROM materials m
       JOIN courses c ON c.id = m.course_id
       JOIN enrollments e ON e.course_id = c.id
       WHERE e.student_id = $1
       ORDER BY m.created_at DESC`,
      [req.user.id]
    );
    res.json({ materials: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch materials' });
  }
}

async function updateProfile(req, res) {
  try {
    const { full_name, phone, avatar_url } = req.body;
    const result = await db.query(
      `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone),
       avatar_url = COALESCE($3, avatar_url), updated_at = NOW()
       WHERE id = $4 RETURNING id, full_name, email, phone, avatar_url`,
      [full_name, phone, avatar_url, req.user.id]
    );
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

module.exports = { myCourses, myMaterials, updateProfile };
