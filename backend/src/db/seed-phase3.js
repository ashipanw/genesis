const { pool } = require('./pool');

async function seed() {
  try {
    const admin = await pool.query(`SELECT id FROM users WHERE email = 'admin@genesis.edu'`);
    if (!admin.rows.length) {
      console.log('⚠️  Run npm run seed first (admin not found) — skipping phase 3 seed.');
      return;
    }
    const adminId = admin.rows[0].id;

    // ---------- Current affairs (1 featured + 4 mini cards) ----------
    const affairs = [
      {
        title: 'Union Budget 2026: Key Highlights for Civil Services Aspirants',
        slug: 'union-budget-2026-highlights',
        summary: 'A breakdown of the announcements most relevant to UPSC, Banking and SSC exams this year.',
        category: 'Economy',
        featured: true,
      },
      {
        title: 'India\u2019s New National Education Policy Update',
        slug: 'nep-update-2026',
        summary: 'What changed in the latest NEP review and why it matters for GS Paper II.',
        category: 'Polity',
        featured: false,
      },
      {
        title: 'ISRO\u2019s Next Lunar Mission Timeline Announced',
        slug: 'isro-lunar-mission-timeline',
        summary: 'Key facts and mission objectives likely to appear in Science & Tech sections.',
        category: 'Science & Tech',
        featured: false,
      },
      {
        title: 'RBI Monetary Policy: Repo Rate Decision Explained',
        slug: 'rbi-monetary-policy-explained',
        summary: 'A simplified explainer on the latest repo rate move and its economic implications.',
        category: 'Economy',
        featured: false,
      },
      {
        title: 'Climate Summit 2026: India\u2019s Commitments',
        slug: 'climate-summit-2026-india',
        summary: 'Summary of India\u2019s pledges and how they tie into International Relations topics.',
        category: 'International Relations',
        featured: false,
      },
    ];

    for (const a of affairs) {
      await pool.query(
        `INSERT INTO current_affairs (title, slug, summary, category, is_featured, created_by)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (slug) DO NOTHING`,
        [a.title, a.slug, a.summary, a.category, a.featured, adminId]
      );
    }

    // ---------- Toppers (1 featured + 3 small) ----------
    const toppers = [
      {
        name: 'Priya Raghavan', exam: 'UPSC Civil Services', rank: 'AIR 14', year: 2025,
        quote: 'Genesis\u2019 mentorship and mock test discipline made all the difference in my final attempt.',
        course: 'UPSC Civil Services Foundation', featured: true,
      },
      {
        name: 'Karan Mehta', exam: 'SBI PO', rank: 'AIR 9', year: 2025,
        quote: 'The quant and reasoning drills every week built real exam speed.',
        course: 'Banking & SSC Exam Mastery', featured: false,
      },
      {
        name: 'Sneha Iyer', exam: 'SSC CGL', rank: 'AIR 22', year: 2025,
        quote: 'Structured weekly tests kept me consistent through the whole prep cycle.',
        course: 'Banking & SSC Exam Mastery', featured: false,
      },
      {
        name: 'Arjun Nair', exam: 'UPSC Civil Services', rank: 'AIR 56', year: 2024,
        quote: 'The personalised feedback on my answer writing was the turning point.',
        course: 'UPSC Civil Services Foundation', featured: false,
      },
    ];

    for (const t of toppers) {
      const exists = await pool.query(
        `SELECT id FROM toppers WHERE student_name = $1 AND exam_name = $2 AND year = $3`,
        [t.name, t.exam, t.year]
      );
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO toppers (student_name, exam_name, rank, year, quote, course_name, is_featured)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [t.name, t.exam, t.rank, t.year, t.quote, t.course, t.featured]
        );
      }
    }

    // ---------- Resources (4 cards) ----------
    const resources = [
      { title: 'UPSC Prelims Syllabus Map (PDF)', description: 'A complete one-page map of the GS Prelims syllabus.', type: 'pdf', category: 'UPSC' },
      { title: 'Daily Current Affairs Notes Template', description: 'A ready-to-use template for daily CA note-making.', type: 'doc', category: 'Current Affairs' },
      { title: 'Banking Quant Formula Sheet', description: 'All key formulas for SBI/IBPS quantitative aptitude.', type: 'pdf', category: 'Banking' },
      { title: 'Answer Writing Masterclass (Recording)', description: 'A recorded session on structuring 10-mark UPSC Mains answers.', type: 'video', category: 'UPSC' },
    ];

    for (const r of resources) {
      const exists = await pool.query(`SELECT id FROM resources WHERE title = $1`, [r.title]);
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO resources (title, description, file_url, resource_type, category, created_by)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [r.title, r.description, 'https://example.com/placeholder-resource', r.type, r.category, adminId]
        );
      }
    }

    // ---------- Events (3 cards) ----------
    const events = [
      { title: 'Free Mock Test Marathon', description: 'A full-day mock test event open to all aspirants.', daysFromNow: 7, location: 'Genesis Bengaluru Campus' },
      { title: 'Faculty AMA: Cracking GS Paper II', description: 'Live Q&A with our senior Polity faculty.', daysFromNow: 14, location: 'Online (Zoom)' },
      { title: 'Topper Talk: Journey to AIR 14', description: 'Priya Raghavan shares her UPSC preparation strategy.', daysFromNow: 21, location: 'Genesis Bengaluru Campus' },
    ];

    for (const e of events) {
      const exists = await pool.query(`SELECT id FROM events WHERE title = $1`, [e.title]);
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO events (title, description, event_date, location, created_by)
           VALUES ($1,$2, NOW() + INTERVAL '${e.daysFromNow} days',$3,$4)`,
          [e.title, e.description, e.location, adminId]
        );
      }
    }

    console.log('✅ Phase 3 seed completed — current affairs, toppers, resources, and events created.');
  } catch (err) {
    console.error('❌ Phase 3 seed failed:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
