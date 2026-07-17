const Stripe = require('stripe');
const db = require('../db/pool');
const { sendEmail, templates } = require('../services/emailService');

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

// Creates a Stripe Checkout session for a course purchase.
// IMPORTANT: this is built against Stripe TEST MODE keys. Swap in live keys
// only after testing the full flow end-to-end, including the webhook.
async function createCheckoutSession(req, res) {
  try {
    const { course_id } = req.body;
    const courseResult = await db.query('SELECT * FROM courses WHERE id = $1 AND is_published = true', [course_id]);
    if (!courseResult.rows.length) return res.status(404).json({ error: 'Course not found' });
    const course = courseResult.rows[0];

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: { name: course.title, description: course.short_description || undefined },
            unit_amount: Math.round(Number(course.price) * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard?payment=success`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/courses/${course.slug}?payment=cancelled`,
      metadata: { student_id: req.user.id, course_id: course.id },
    });

    await db.query(
      `INSERT INTO payments (student_id, course_id, stripe_session_id, amount, currency, status)
       VALUES ($1,$2,$3,$4,'inr','pending')`,
      [req.user.id, course.id, session.id, course.price]
    );

    res.json({ checkout_url: session.url, session_id: session.id });
  } catch (err) {
    console.error('[stripe] checkout session failed:', err.message);
    res.status(500).json({ error: 'Could not start checkout. Please try again.' });
  }
}

// Stripe webhook — must receive the RAW request body (see app.js wiring).
async function handleWebhook(req, res) {
  const stripe = getStripe();
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('[stripe] webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    try {
      const payment = await db.query(
        `UPDATE payments SET status = 'paid', stripe_payment_intent = $1, updated_at = NOW()
         WHERE stripe_session_id = $2 RETURNING *`,
        [session.payment_intent, session.id]
      );

      if (payment.rows.length) {
        const { student_id, course_id, amount } = payment.rows[0];
        await db.query(
          `INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
          [student_id, course_id]
        );
        const info = await db.query(
          `SELECT u.email, c.title FROM users u, courses c WHERE u.id = $1 AND c.id = $2`,
          [student_id, course_id]
        );
        if (info.rows.length) {
          sendEmail({
            to: info.rows[0].email,
            userId: student_id,
            type: 'paymentReceived',
            ...templates.paymentReceived(info.rows[0].title, amount),
          });
        }
      }
    } catch (err) {
      console.error('[stripe] failed to process completed checkout:', err.message);
    }
  }

  res.json({ received: true });
}

async function myPayments(req, res) {
  const result = await db.query(
    `SELECT p.id, p.amount, p.currency, p.status, p.created_at, c.title AS course_title
     FROM payments p JOIN courses c ON c.id = p.course_id
     WHERE p.student_id = $1 ORDER BY p.created_at DESC`,
    [req.user.id]
  );
  res.json({ payments: result.rows });
}

module.exports = { createCheckoutSession, handleWebhook, myPayments };
