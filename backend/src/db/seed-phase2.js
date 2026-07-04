const { pool } = require('./pool');

async function seed() {
  try {
    const admin = await pool.query(`SELECT id FROM users WHERE email = 'admin@genesis.edu'`);
    const student = await pool.query(`SELECT id FROM users WHERE email = 'student@genesis.edu'`);
    const course = await pool.query(`SELECT id FROM courses WHERE slug = 'upsc-civil-services-foundation'`);

    if (!admin.rows.length || !student.rows.length || !course.rows.length) {
      console.log('⚠️  Run npm run seed first (admin/student/course not found) — skipping phase 2 seed.');
      return;
    }

    const adminId = admin.rows[0].id;
    const studentId = student.rows[0].id;
    const courseId = course.rows[0].id;

    await pool.query(
      `INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [studentId, courseId]
    );

    const existingTest = await pool.query(
      `SELECT id FROM tests WHERE course_id = $1 AND title = 'Current Affairs Mock Test 1'`,
      [courseId]
    );

    let testId;
    if (existingTest.rows.length) {
      testId = existingTest.rows[0].id;
    } else {
      const test = await pool.query(
        `INSERT INTO tests (course_id, title, description, duration_minutes, passing_marks, is_published, created_by)
         VALUES ($1,'Current Affairs Mock Test 1','A short mock test covering recent current affairs.',20,2,true,$2)
         RETURNING id`,
        [courseId, adminId]
      );
      testId = test.rows[0].id;

      const questions = [
        {
          q: 'Which constitutional body conducts elections in India?',
          a: 'Election Commission of India', b: 'Supreme Court', c: 'NITI Aayog', d: 'Parliament',
          correct: 'A',
        },
        {
          q: 'The Five-Year Plans in India were modeled after which country\u2019s planning system?',
          a: 'USA', b: 'USSR', c: 'UK', d: 'Japan',
          correct: 'B',
        },
        {
          q: 'Which article of the Indian Constitution abolishes untouchability?',
          a: 'Article 14', b: 'Article 15', c: 'Article 17', d: 'Article 21',
          correct: 'C',
        },
      ];

      for (let i = 0; i < questions.length; i++) {
        const item = questions[i];
        await pool.query(
          `INSERT INTO test_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks, order_index)
           VALUES ($1,$2,$3,$4,$5,$6,$7,1,$8)`,
          [testId, item.q, item.a, item.b, item.c, item.d, item.correct, i]
        );
      }

      await pool.query(
        `UPDATE tests SET total_marks = (SELECT COUNT(*) FROM test_questions WHERE test_id = $1) WHERE id = $1`,
        [testId]
      );
    }

    console.log('✅ Phase 2 seed completed — demo test created and student enrolled.');
  } catch (err) {
    console.error('❌ Phase 2 seed failed:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
