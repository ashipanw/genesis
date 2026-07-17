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

// ---------- Homepage success stories (testimonials) ----------

async function listTestimonialsAdmin(req, res) {
  const result = await db.query(`SELECT * FROM testimonials ORDER BY created_at DESC`);
  res.json({ testimonials: result.rows });
}

async function createTestimonial(req, res) {
  const { student_name, student_photo_url, course_name, rating, content, is_published } = req.body;
  if (!student_name || !content) {
    return res.status(400).json({ error: 'student_name and content are required' });
  }
  const result = await db.query(
    `INSERT INTO testimonials (student_name, student_photo_url, course_name, rating, content, is_published)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [student_name, student_photo_url || null, course_name || null, rating || 5, content, is_published ?? true]
  );
  res.status(201).json({ testimonial: result.rows[0] });
}

async function updateTestimonial(req, res) {
  const { id } = req.params;
  const fields = ['student_name', 'student_photo_url', 'course_name', 'rating', 'content', 'is_published'];
  const updates = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  const result = await db.query(
    `UPDATE testimonials SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Story not found' });
  res.json({ testimonial: result.rows[0] });
}

async function deleteTestimonial(req, res) {
  await db.query('DELETE FROM testimonials WHERE id = $1', [req.params.id]);
  res.json({ message: 'Story deleted' });
}

// ---------- Current affairs ----------

async function listCurrentAffairsAdmin(req, res) {
  const result = await db.query(`SELECT * FROM current_affairs ORDER BY published_at DESC`);
  res.json({ items: result.rows });
}

async function createCurrentAffair(req, res) {
  const { title, slug, summary, content, cover_image_url, category, is_featured, is_published } = req.body;
  if (!title || !slug) return res.status(400).json({ error: 'title and slug are required' });
  try {
    const result = await db.query(
      `INSERT INTO current_affairs (title, slug, summary, content, cover_image_url, category, is_featured, is_published, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [title, slug, summary, content, cover_image_url || null, category || 'National', is_featured ?? false, is_published ?? true, req.user.id]
    );
    res.status(201).json({ item: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'An item with this slug already exists' });
    res.status(500).json({ error: 'Failed to create current affairs item' });
  }
}

async function updateCurrentAffair(req, res) {
  const { id } = req.params;
  const fields = ['title', 'summary', 'content', 'cover_image_url', 'category', 'is_featured', 'is_published'];
  const updates = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  const result = await db.query(
    `UPDATE current_affairs SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Item not found' });
  res.json({ item: result.rows[0] });
}

async function deleteCurrentAffair(req, res) {
  await db.query('DELETE FROM current_affairs WHERE id = $1', [req.params.id]);
  res.json({ message: 'Item deleted' });
}

// ---------- Toppers ----------

async function listToppersAdmin(req, res) {
  const result = await db.query(`SELECT * FROM toppers ORDER BY created_at DESC`);
  res.json({ toppers: result.rows });
}

async function createTopper(req, res) {
  const { student_name, photo_url, exam_name, rank, year, quote, course_name, is_featured, is_published } = req.body;
  if (!student_name || !exam_name) return res.status(400).json({ error: 'student_name and exam_name are required' });
  const result = await db.query(
    `INSERT INTO toppers (student_name, photo_url, exam_name, rank, year, quote, course_name, is_featured, is_published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [student_name, photo_url || null, exam_name, rank, year, quote, course_name, is_featured ?? false, is_published ?? true]
  );
  res.status(201).json({ topper: result.rows[0] });
}

async function updateTopper(req, res) {
  const { id } = req.params;
  const fields = ['student_name', 'photo_url', 'exam_name', 'rank', 'year', 'quote', 'course_name', 'is_featured', 'is_published'];
  const updates = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  const result = await db.query(`UPDATE toppers SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`, params);
  if (!result.rows.length) return res.status(404).json({ error: 'Topper not found' });
  res.json({ topper: result.rows[0] });
}

async function deleteTopper(req, res) {
  await db.query('DELETE FROM toppers WHERE id = $1', [req.params.id]);
  res.json({ message: 'Topper deleted' });
}

// ---------- Resources ----------

async function listResourcesAdmin(req, res) {
  const result = await db.query(`SELECT * FROM resources ORDER BY created_at DESC`);
  res.json({ resources: result.rows });
}

async function createResource(req, res) {
  const { title, description, file_url, thumbnail_url, resource_type, category, is_published } = req.body;
  if (!title || !file_url) return res.status(400).json({ error: 'title and file_url are required' });
  const result = await db.query(
    `INSERT INTO resources (title, description, file_url, thumbnail_url, resource_type, category, is_published, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [title, description, file_url, thumbnail_url || null, resource_type || 'pdf', category, is_published ?? true, req.user.id]
  );
  res.status(201).json({ resource: result.rows[0] });
}

async function updateResource(req, res) {
  const { id } = req.params;
  const fields = ['title', 'description', 'file_url', 'thumbnail_url', 'resource_type', 'category', 'is_published'];
  const updates = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  const result = await db.query(`UPDATE resources SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`, params);
  if (!result.rows.length) return res.status(404).json({ error: 'Resource not found' });
  res.json({ resource: result.rows[0] });
}

async function deleteResource(req, res) {
  await db.query('DELETE FROM resources WHERE id = $1', [req.params.id]);
  res.json({ message: 'Resource deleted' });
}

// ---------- Events ----------

async function listEventsAdmin(req, res) {
  const result = await db.query(`SELECT * FROM events ORDER BY event_date DESC`);
  res.json({ events: result.rows });
}

async function createEvent(req, res) {
  const { title, description, cover_image_url, event_date, location, is_published } = req.body;
  if (!title || !event_date) return res.status(400).json({ error: 'title and event_date are required' });
  const result = await db.query(
    `INSERT INTO events (title, description, cover_image_url, event_date, location, is_published, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [title, description, cover_image_url || null, event_date, location, is_published ?? true, req.user.id]
  );
  res.status(201).json({ event: result.rows[0] });
}

async function updateEvent(req, res) {
  const { id } = req.params;
  const fields = ['title', 'description', 'cover_image_url', 'event_date', 'location', 'is_published'];
  const updates = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      updates.push(`${f} = $${params.length}`);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  const result = await db.query(`UPDATE events SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`, params);
  if (!result.rows.length) return res.status(404).json({ error: 'Event not found' });
  res.json({ event: result.rows[0] });
}

async function deleteEvent(req, res) {
  await db.query('DELETE FROM events WHERE id = $1', [req.params.id]);
  res.json({ message: 'Event deleted' });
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
  listTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  listCurrentAffairsAdmin,
  createCurrentAffair,
  updateCurrentAffair,
  deleteCurrentAffair,
  listToppersAdmin,
  createTopper,
  updateTopper,
  deleteTopper,
  listResourcesAdmin,
  createResource,
  updateResource,
  deleteResource,
  listEventsAdmin,
  createEvent,
  updateEvent,
  deleteEvent,
};
