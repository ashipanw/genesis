const bcrypt = require('bcryptjs');
const { pool } = require('./pool');

async function seed() {
  try {
    const adminPassword = await bcrypt.hash('Admin@12345', 10);
    const studentPassword = await bcrypt.hash('Student@12345', 10);

    const admin = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1,$2,$3,'admin')
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      ['Genesis Admin', 'admin@genesis.edu', adminPassword]
    );

    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1,$2,$3,'student')
       ON CONFLICT (email) DO NOTHING`,
      ['Demo Student', 'student@genesis.edu', studentPassword]
    );

    const adminId = admin.rows[0]?.id || (
      await pool.query(`SELECT id FROM users WHERE email='admin@genesis.edu'`)
    ).rows[0].id;

    const courses = [
      {
        title: 'UPSC Civil Services Foundation',
        slug: 'upsc-civil-services-foundation',
        short_description: 'Comprehensive foundation course for UPSC aspirants.',
        description: 'A complete 1-year program covering Prelims and Mains syllabus with mock tests, mentorship, and current affairs.',
        category: 'Civil Services',
        duration_weeks: 48,
        price: 45000,
        level: 'beginner',
      },
      {
        title: 'Banking & SSC Exam Mastery',
        slug: 'banking-ssc-exam-mastery',
        short_description: 'Crack banking and SSC exams with structured prep.',
        description: 'Covers quantitative aptitude, reasoning, English, and general awareness with weekly tests.',
        category: 'Banking & SSC',
        duration_weeks: 24,
        price: 18000,
        level: 'intermediate',
      },
      {
        title: 'Spoken English & Personality Development',
        slug: 'spoken-english-personality-development',
        short_description: 'Build confidence and communication skills.',
        description: 'Practical sessions on grammar, vocabulary, public speaking, and interview skills.',
        category: 'Skill Development',
        duration_weeks: 12,
        price: 9000,
        level: 'beginner',
      },
    ];

    for (const c of courses) {
      await pool.query(
        `INSERT INTO courses (title, slug, short_description, description, category, duration_weeks, price, level, is_published, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,$9)
         ON CONFLICT (slug) DO NOTHING`,
        [c.title, c.slug, c.short_description, c.description, c.category, c.duration_weeks, c.price, c.level, adminId]
      );
    }

    await pool.query(
      `INSERT INTO testimonials (student_name, course_name, rating, content)
       VALUES
       ('Ananya Sharma','UPSC Civil Services Foundation',5,'Genesis gave me the structure and mentorship I needed to clear Prelims on my first attempt.'),
       ('Rohit Verma','Banking & SSC Exam Mastery',5,'The weekly mock tests were a game changer for my speed and accuracy.'),
       ('Priya Nair','Spoken English & Personality Development',4,'My confidence in interviews improved massively within 3 months.')
       ON CONFLICT DO NOTHING`
    );

    await pool.query(
      `INSERT INTO announcements (title, content, audience, created_by)
       VALUES ('New Batch Starting','New batches for UPSC Foundation start next Monday. Limited seats available.','all',$1)`,
      [adminId]
    );

    console.log('✅ Seed completed');
    console.log('   Admin login: admin@genesis.edu / Admin@12345');
    console.log('   Student login: student@genesis.edu / Student@12345');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
