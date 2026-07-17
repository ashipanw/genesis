const db = require('../db/pool');

async function listCourses(req, res) {
  try {
    const { category, level, search } = req.query;
    const conditions = ['is_published = true'];
    const params = [];

    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (level) {
      params.push(level);
      conditions.push(`level = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`title ILIKE $${params.length}`);
    }

    const query = `SELECT id, title, slug, short_description, thumbnail_url, category, duration_weeks, price, level
                    FROM courses WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`;
    const result = await db.query(query, params);
    res.json({ courses: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
}

async function getCourseBySlug(req, res) {
  try {
    const { slug } = req.params;
    const result = await db.query('SELECT * FROM courses WHERE slug = $1 AND is_published = true', [slug]);
    if (!result.rows.length) return res.status(404).json({ error: 'Course not found' });

    const faculty = await db.query(
      `SELECT fp.id, u.full_name, fp.designation, fp.bio
       FROM course_faculty cf
       JOIN faculty_profiles fp ON fp.id = cf.faculty_id
       JOIN users u ON u.id = fp.user_id
       WHERE cf.course_id = $1`,
      [result.rows[0].id]
    );

    res.json({ course: result.rows[0], faculty: faculty.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch course' });
  }
}

async function createCourse(req, res) {
  try {
    const { title, slug, short_description, description, category, duration_weeks, price, level, is_published } = req.body;
    if (!title || !slug) return res.status(400).json({ error: 'title and slug are required' });

    const result = await db.query(
      `INSERT INTO courses (title, slug, short_description, description, category, duration_weeks, price, level, is_published, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [title, slug, short_description, description, category, duration_weeks, price, level || 'beginner', is_published ?? false, req.user.id]
    );
    res.status(201).json({ course: result.rows[0] });
  } catch (err) {
    console.error(err);
    if (err.code === '23505') return res.status(409).json({ error: 'A course with this slug already exists' });
    res.status(500).json({ error: 'Failed to create course' });
  }
}

async function updateCourse(req, res) {
  try {
    const { id } = req.params;
    const fields = ['title', 'short_description', 'description', 'category', 'duration_weeks', 'price', 'level', 'is_published', 'thumbnail_url'];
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
      `UPDATE courses SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Course not found' });
    res.json({ course: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update course' });
  }
}

async function deleteCourse(req, res) {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM courses WHERE id = $1', [id]);
    res.json({ message: 'Course deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete course' });
  }
}

module.exports = { listCourses, getCourseBySlug, createCourse, updateCourse, deleteCourse };
