const db = require('../db/pool');
const { sendEmail, templates } = require('../services/emailService');

async function listTestimonials(req, res) {
  const result = await db.query(
    `SELECT id, student_name, student_photo_url, course_name, rating, content
     FROM testimonials WHERE is_published = true ORDER BY created_at DESC LIMIT 20`
  );
  res.json({ testimonials: result.rows });
}

async function listFaculty(req, res) {
  const result = await db.query(
    `SELECT fp.id, u.full_name, u.avatar_url, fp.designation, fp.bio, fp.subjects, fp.years_experience
     FROM faculty_profiles fp JOIN users u ON u.id = fp.user_id ORDER BY fp.years_experience DESC`
  );
  res.json({ faculty: result.rows });
}

async function listBlogPosts(req, res) {
  const result = await db.query(
    `SELECT id, title, slug, excerpt, cover_image_url, created_at
     FROM blog_posts WHERE is_published = true ORDER BY created_at DESC LIMIT 50`
  );
  res.json({ posts: result.rows });
}

async function getBlogPost(req, res) {
  const result = await db.query(
    `SELECT bp.*, u.full_name AS author_name FROM blog_posts bp
     LEFT JOIN users u ON u.id = bp.author_id
     WHERE bp.slug = $1 AND bp.is_published = true`,
    [req.params.slug]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Post not found' });
  res.json({ post: result.rows[0] });
}

async function listAnnouncements(req, res) {
  const result = await db.query(
    `SELECT id, title, content, created_at FROM announcements WHERE is_published = true ORDER BY created_at DESC LIMIT 10`
  );
  res.json({ announcements: result.rows });
}

async function submitContactForm(req, res) {
  const { name, email, phone, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email and message are required' });
  }
  const result = await db.query(
    `INSERT INTO contact_messages (name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [name, email, phone, subject, message]
  );
  sendEmail({ to: email, type: 'contactReceipt', ...templates.contactReceipt(name) });
  res.status(201).json({ message: 'Thanks for reaching out — our team will contact you shortly.', id: result.rows[0].id });
}

module.exports = {
  listTestimonials,
  listFaculty,
  listBlogPosts,
  getBlogPost,
  listAnnouncements,
  submitContactForm,
};
