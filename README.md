# Genesis Coaching Institute — Web Platform

A full-stack, containerized web platform for a coaching institute: public marketing site,
student authentication + dashboard, and an admin API for managing courses, students,
materials, announcements, and a basic blog.

```
genesis/
├── backend/                  Node.js + Express REST API (JWT auth, PostgreSQL)
│   ├── src/
│   │   ├── app.js            Express app & middleware wiring
│   │   ├── server.js         Entry point
│   │   ├── config/
│   │   ├── controllers/      auth, courses, student, admin, public content, tests, payments
│   │   ├── routes/
│   │   ├── middleware/auth.js
│   │   ├── services/
│   │   │   └── emailService.js   nodemailer (SMTP/SES), dry-run by default
│   │   └── db/
│   │       ├── pool.js       pg connection pool
│   │       ├── schema.sql    core schema (users, courses, enrollments, blog, etc.)
│   │       ├── schema-phase2.sql  tests, payments, notification_log
│   │       ├── migrate.js / migrate-phase2.js / migrate-phase3.js
│   │       └── seed.js / seed-phase2.js / seed-phase3.js
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
│
├── frontend/                 Next.js 16 (App Router) + Tailwind CSS v4
│   ├── src/
│   │   ├── app/               Home, Courses, Course detail, Login, Register,
│   │   │                      Forgot/Reset password, Dashboard (+ Mock tests,
│   │   │                      test-taking), Admin, About, Contact
│   │   ├── components/        Navbar, Footer, Hero, Stats, CourseCard,
│   │   │                      Testimonials, EnrollButton (Stripe checkout)
│   │   └── lib/                api.ts (fetch client), auth.ts (session helpers)
│   ├── Dockerfile             multi-stage, Next.js "standalone" output
│   ├── next.config.ts
│   ├── package.json
│   └── .env.example
│
├── nginx/
│   └── nginx.conf             reverse proxy: / → frontend, /api → backend
│
├── k8s/                       Kubernetes manifests for AWS EKS
│   ├── 00-namespace.yaml
│   ├── 01-configmap-secret.yaml
│   ├── 02-postgres-statefulset.yaml   (optional — use RDS in prod instead)
│   ├── 03-backend-deployment.yaml     Deployment + Service + HPA
│   ├── 04-frontend-deployment.yaml    Deployment + Service + HPA
│   ├── 05-ingress.yaml                ALB Ingress
│   └── 06-migrate-job.yaml            one-off DB migrate/seed Job
│
├── docker-compose.yml         full stack for a single Linux box (or local dev)
├── .env.example                root compose environment
└── README.md                   you are here
```

---

## 1. Architecture

```
                         ┌───────────────────────┐
        Browser ───────► │   NGINX (port 80/443) │
                         └─────────┬─────────────┘
                     /             │            /api
                     ▼                          ▼
            ┌──────────────────┐      ┌─────────────────────┐
            │ Next.js frontend │      │ Express backend API │
            │   (port 3000)    │      │     (port 4000)      │
            └──────────────────┘      └──────────┬───────────┘
                                                  ▼
                                        ┌────────────────────┐
                                        │  PostgreSQL 16      │
                                        │ (RDS in prod / pg   │
                                        │  container in dev)  │
                                        └────────────────────┘
```

- **Frontend**: Next.js App Router, server components fetch public data (courses,
  testimonials) at request time; client components handle auth forms and the
  student/admin dashboards using a JWT stored client-side.
- **Backend**: stateless REST API — any number of replicas can run behind a load
  balancer. JWT auth, bcrypt password hashing, role-based middleware
  (`student` / `admin` / `faculty`).
- **Database**: PostgreSQL. Schema covers users, courses, enrollments, materials,
  announcements, blog posts, testimonials, and contact messages.

This design comfortably handles ~50 concurrent users on a single small EC2 instance,
and scales horizontally on EKS via the included HPAs.

---

## 2. Running locally without Docker (development)

**Prerequisites:** Node.js 20+, PostgreSQL 16 (local or Docker).

```bash
# 1. Database
createdb genesis_db   # or run: docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=genesis -e POSTGRES_USER=genesis -e POSTGRES_DB=genesis_db postgres:16-alpine

# 2. Backend
cd backend
cp .env.example .env        # edit DB credentials / JWT_SECRET
npm install
npm run migrate             # creates tables
npm run migrate:phase2      # adds tests, payments, notification_log tables
npm run seed                # demo admin/student/courses
npm run seed:phase2         # demo mock test + enrollment
npm run migrate:phase3      # adds current_affairs, toppers, resources, events tables
npm run seed:phase3         # demo content for every homepage section
npm run dev                 # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000/api
npm install
npm run dev                 # http://localhost:3000
```

Demo logins after seeding:
- Admin: `admin@genesis.edu` / `Admin@12345`
- Student: `student@genesis.edu` / `Student@12345`

---

## 3. Running as containers on a single Linux box (Docker Compose)

This is the fastest path to a fully working, production-like deployment on **any**
standalone Linux server (a bare-metal box, a single EC2 instance, a DigitalOcean
droplet, etc.) using only Docker.

**Prerequisites:** Docker Engine 24+, Docker Compose v2 (`docker compose version`).

```bash
git clone <this-repo> genesis && cd genesis

cp .env.example .env
nano .env        # set DB_PASSWORD and JWT_SECRET to real values

docker compose build
docker compose up -d

# Run the database migration + seed once, inside the running backend container
docker compose exec backend node src/db/migrate.js
docker compose exec backend node src/db/seed.js
docker compose exec backend node src/db/migrate-phase2.js
docker compose exec backend node src/db/seed-phase2.js
docker compose exec backend node src/db/migrate-phase3.js
docker compose exec backend node src/db/seed-phase3.js
```

Visit `http://<server-ip>/` — NGINX on port 80 proxies `/api/*` to the backend and
everything else to the Next.js frontend.

Useful commands:

```bash
docker compose ps                  # status of all 4 containers
docker compose logs -f backend     # tail backend logs
docker compose logs -f frontend
docker compose down                # stop everything (keeps the postgres volume)
docker compose down -v             # stop and wipe the database volume
```

To put this behind a real domain with HTTPS, run [Certbot](https://certbot.eff.org/)
against the `nginx` container (or place an AWS ALB / Cloudflare in front of it) and
update `CORS_ORIGIN`, `NEXT_PUBLIC_API_URL`, and `NEXT_PUBLIC_SITE_URL` in `.env`
accordingly, then `docker compose up -d --build`.

### Building and running each container individually (no Compose)

If you'd rather run things by hand:

```bash
docker network create genesis_net

docker run -d --name genesis_postgres --network genesis_net \
  -e POSTGRES_USER=genesis -e POSTGRES_PASSWORD=genesis -e POSTGRES_DB=genesis_db \
  -v genesis_pg_data:/var/lib/postgresql/data postgres:16-alpine

docker build -t genesis-backend ./backend
docker run -d --name genesis_backend --network genesis_net -p 4000:4000 \
  -e DB_HOST=genesis_postgres -e DB_USER=genesis -e DB_PASSWORD=genesis -e DB_NAME=genesis_db \
  -e JWT_SECRET=change_this_to_a_long_random_secret \
  genesis-backend

docker exec genesis_backend node src/db/migrate.js
docker exec genesis_backend node src/db/seed.js

docker build -t genesis-frontend ./frontend \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000/api \
  --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3000
docker run -d --name genesis_frontend --network genesis_net -p 3000:3000 \
  genesis-frontend
```

Note the frontend's `NEXT_PUBLIC_*` values are baked into the build above via
`--build-arg`, not passed with `-e` — Next.js inlines them into the client JS
bundle at build time, so a `docker run -e NEXT_PUBLIC_API_URL=...` would
silently have no effect on an already-built image.

---

## 4. Deploying to AWS with Docker + Kubernetes (EKS)

### 4.1 Push images to ECR

```bash
aws ecr create-repository --repository-name genesis-backend
aws ecr create-repository --repository-name genesis-frontend

aws ecr get-login-password --region <REGION> | \
  docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com

docker build -t genesis-backend ./backend
docker tag genesis-backend:latest <ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com/genesis-backend:latest
docker push <ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com/genesis-backend:latest

docker build -t genesis-frontend ./frontend \
  --build-arg NEXT_PUBLIC_API_URL=https://www.genesiscoaching.example/api \
  --build-arg NEXT_PUBLIC_SITE_URL=https://www.genesiscoaching.example
docker tag genesis-frontend:latest <ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com/genesis-frontend:latest
docker push <ACCOUNT_ID>.dkr.ecr.<REGION>.amazonaws.com/genesis-frontend:latest
```

### 4.2 Provision infrastructure

- **EKS cluster** (e.g. via `eksctl create cluster --name genesis --nodes 2 --node-type t3.medium`)
- **AWS Load Balancer Controller** installed on the cluster (required for `k8s/05-ingress.yaml`)
- **RDS PostgreSQL** instance (recommended for production instead of the in-cluster
  StatefulSet) — note its endpoint, username, password, and DB name
- **ACM certificate** for your domain, and a **Route 53** hosted zone pointed at the
  ALB once it's provisioned
- **S3 bucket + CloudFront** for static assets (course thumbnails, uploaded materials)
  if you extend file storage beyond local disk

### 4.3 Configure and apply manifests

Edit before applying:
- `k8s/01-configmap-secret.yaml` — set `DB_HOST` to your RDS endpoint, real `CORS_ORIGIN`/
  `FRONTEND_URL`/`UPLOAD_PUBLIC_URL`, and replace the placeholder `DB_PASSWORD` / `JWT_SECRET`
  secrets (better: manage secrets via AWS Secrets Manager + External Secrets Operator).
  Note: `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SITE_URL` are deliberately **not** here — see 4.1,
  they're set via `--build-arg` when the frontend image is built, not via the ConfigMap.
- `k8s/03-backend-deployment.yaml`, `04-frontend-deployment.yaml`, `06-migrate-job.yaml`
  — replace `<ECR_REPO_URI>` with your ECR registry URI
- `k8s/05-ingress.yaml` — replace `<ACM_CERTIFICATE_ARN>` and the `host` with your domain
- Skip `k8s/02-postgres-statefulset.yaml` entirely if you're using RDS

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap-secret.yaml
# kubectl apply -f k8s/02-postgres-statefulset.yaml   # only if NOT using RDS
kubectl apply -f k8s/03-backend-deployment.yaml
kubectl apply -f k8s/04-frontend-deployment.yaml
kubectl apply -f k8s/05-ingress.yaml

# one-off: create tables and seed demo data
kubectl apply -f k8s/06-migrate-job.yaml
kubectl logs -f job/genesis-migrate -n genesis
```

Check rollout:

```bash
kubectl get pods -n genesis
kubectl get ingress -n genesis      # shows the ALB hostname once provisioned
```

Point your Route 53 record (or domain registrar) at the ALB hostname shown above.

### 4.4 Scaling

Both Deployments ship with a `HorizontalPodAutoscaler` (2–6 replicas, 70% CPU target),
which is comfortably more than needed for ~50 concurrent users but gives headroom for
spikes (exam result days, admission deadlines, etc.). Adjust `minReplicas`/`maxReplicas`
in `03-backend-deployment.yaml` / `04-frontend-deployment.yaml` as real traffic data
comes in.

---

## 5. Environment variables reference

**Backend** (`backend/.env`):

| Variable | Description |
|---|---|
| `PORT` | API port (default `4000`) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `JWT_SECRET` | long random string — **must** be changed in production |
| `JWT_EXPIRES_IN` | token lifetime, e.g. `7d` |
| `CORS_ORIGIN` | allowed frontend origin |
| `FRONTEND_URL` | used to build password-reset links and Stripe redirect URLs |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | email delivery — leave `SMTP_HOST` blank for dry-run mode (logs only) |
| `EMAIL_FROM` | from-address for outgoing email |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments — use TEST MODE keys first |
| `UPLOAD_DIR` | where uploaded files are saved on disk; defaults to `<backend>/uploads` |
| `UPLOAD_PUBLIC_URL` | base URL the browser uses to load uploaded images; defaults to this server's own origin + `/uploads` |

**Frontend** (`frontend/.env.local` for local dev, or `--build-arg` for Docker/K8s — see section 6.1):

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | base URL of the backend API, e.g. `https://domain/api` |
| `NEXT_PUBLIC_SITE_URL` | public site URL, used for SEO metadata |

> **Important:** `NEXT_PUBLIC_*` variables are inlined into the client JS bundle by
> Next.js at **build time**, not read at container runtime. For local `npm run dev`,
> `.env.local` works as expected. For Docker/Compose/Kubernetes, they must be passed
> as `--build-arg` when the image is built (see `frontend/Dockerfile` and section 6.1)
> — setting them as a runtime environment variable on an already-built image has no
> effect.

---

## 6. API surface (summary)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Student self-registration |
| POST | `/api/auth/login` | — | Login, returns JWT |
| POST | `/api/auth/forgot-password` | — | Issues a reset token |
| POST | `/api/auth/reset-password` | — | Consumes a reset token |
| GET | `/api/auth/me` | JWT | Current user profile |
| GET | `/api/courses` | — | List published courses (filter by `category`, `level`, `search`) |
| GET | `/api/courses/:slug` | — | Course detail + assigned faculty |
| POST/PUT/DELETE | `/api/courses` | admin | Manage courses |
| GET | `/api/student/courses` | student | My enrolled courses |
| GET | `/api/student/materials` | student | My downloadable materials |
| PUT | `/api/student/profile` | student | Update profile |
| GET | `/api/admin/students` | admin | List/manage students |
| POST | `/api/admin/enrollments` | admin | Enroll a student in a course |
| POST | `/api/admin/materials` | admin | Attach a material to a course |
| POST | `/api/admin/announcements` | admin | Publish an announcement |
| GET | `/api/admin/analytics` | admin | Student/course/revenue counters |
| GET/POST/PUT/DELETE | `/api/admin/testimonials` | admin | Manage homepage success stories |
| POST | `/api/admin/upload` | admin | Upload an image (story photo, etc.) |
| GET/POST/PUT/DELETE | `/api/admin/current-affairs` | admin | Manage current affairs items |
| GET/POST/PUT/DELETE | `/api/admin/toppers` | admin | Manage results/toppers |
| GET/POST/PUT/DELETE | `/api/admin/resources` | admin | Manage downloadable resources |
| GET/POST/PUT/DELETE | `/api/admin/events` | admin | Manage events |
| GET | `/api/testimonials`, `/api/faculty`, `/api/blog`, `/api/announcements` | — | Public content |
| GET | `/api/current-affairs[/:slug]` | — | Public current affairs list/detail |
| GET | `/api/toppers` | — | Public results/toppers list |
| GET | `/api/resources` | — | Public resources list |
| POST | `/api/resources/:id/download` | — | Increments download count, returns file URL |
| GET | `/api/events` | — | Public upcoming events |
| POST | `/api/contact` | — | Contact form submission |
| GET | `/api/tests/available` | student | Tests for enrolled courses |
| POST | `/api/tests/:test_id/start` | student | Start or resume an attempt |
| POST | `/api/tests/attempts/:attempt_id/submit` | student | Submit answers, get score |
| GET | `/api/tests/my-results` | student | Past attempt history |
| GET/POST | `/api/tests` | admin | List/create tests |
| POST | `/api/tests/:test_id/questions` | admin | Add a question to a test |
| DELETE | `/api/tests/:id` | admin | Delete a test |
| POST | `/api/payments/checkout` | student | Create a Stripe Checkout session |
| POST | `/api/payments/webhook` | — (Stripe) | Confirms payment, auto-enrolls student |
| GET | `/api/payments/my-payments` | student | Payment history |

---

## 7. Online tests, email, and payments (Phase 2)

These three optional features from the original brief are now implemented on top
of the same schema/API:

### Online test system
- Admin creates a `test` (optionally tied to a course) and adds multiple-choice
  `test_questions` to it, then publishes it.
- Students enrolled in that course see it under **Dashboard → Mock tests**, can
  start/resume a timed attempt, and submit answers — scoring happens server-side
  so answer keys are never exposed to the client.
- `npm run seed:phase2` creates one demo test with 3 questions on the UPSC course
  and enrolls the demo student in it.

### Email notifications
- `backend/src/services/emailService.js` wraps `nodemailer`. With `SMTP_HOST` unset
  it runs in **dry-run mode** — emails are logged to the console and to the
  `notification_log` table instead of actually being sent, so the app works out of
  the box with zero email setup.
- To send real email, set `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASSWORD` to
  either AWS SES's SMTP interface or any SMTP provider (SendGrid, Mailgun, etc.).
- Emails are currently sent for: registration (welcome), forgot-password (reset
  link), admin enrolling a student, course payment received, and contact-form
  receipts.

### Stripe payments (test mode)
- `POST /api/payments/checkout` creates a Stripe Checkout Session for a course and
  records a `pending` row in the `payments` table.
- The `/api/payments/webhook` endpoint listens for `checkout.session.completed`,
  marks the payment `paid`, auto-creates the `enrollment`, and emails a receipt.
  This route is mounted with `express.raw()` (not JSON) because Stripe requires the
  raw body to verify the webhook signature — see the top of `backend/src/app.js`.
- **Setup (test mode):**
  1. Create a free Stripe account, switch to **Test mode**, and copy the test
     **Secret key** into `STRIPE_SECRET_KEY`.
  2. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run:
     ```bash
     stripe listen --forward-to localhost:4000/api/payments/webhook
     ```
     This prints a webhook signing secret — put it in `STRIPE_WEBHOOK_SECRET`.
  3. Log in as a student, open a course page, click **Enroll & pay**, and complete
     checkout with Stripe's test card `4242 4242 4242 4242` (any future expiry/CVC).
  4. Confirm the enrollment appears on the dashboard and a `paid` row exists in
     `payments`.
  5. **Do not switch to live keys** until this whole loop — checkout → webhook →
     enrollment → email — has been verified in test mode, since this is the part
     of the system that touches real money.
- In production, register the webhook endpoint in the Stripe Dashboard
  (`https://your-domain/api/payments/webhook`) instead of using the CLI, and store
  `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` as Kubernetes secrets (already wired
  in `k8s/01-configmap-secret.yaml` and `k8s/03-backend-deployment.yaml`).

---

## 8. Homepage success-story carousel

The homepage now includes a rotating, swipeable carousel of student success
stories (photo + quote), built to be content-manageable without touching code.

- **Frontend**: `frontend/src/components/StoryCarousel.tsx` — autoplay (5.5s),
  drag/swipe support, dot navigation, pauses on hover. Wired into
  `frontend/src/app/page.tsx` in place of the old static testimonials strip.
  Falls back to two demo stories if none are published yet, so the homepage
  never looks empty.
- **Admin UI**: `/admin/stories` (`frontend/src/app/admin/stories/page.tsx`) —
  upload a photo, write the story, set a rating, publish/hide, or delete. Linked
  from the **Manage stories** button on `/admin`.
- **Backend**: 
  - `POST /api/admin/upload` — multipart image upload (jpg/png/webp/gif, 5MB
    max), saves to a local `uploads/` folder and returns a public URL.
    Implemented in `backend/src/controllers/uploadController.js`; served
    statically by Express at `/uploads/*`.
  - `GET/POST/PUT/DELETE /api/admin/testimonials` — CRUD for stories, added in
    `backend/src/controllers/adminController.js`.
  - Public `GET /api/testimonials` (unchanged) feeds the homepage carousel with
    only `is_published = true` rows.
- **Storage**: in Docker Compose, uploads persist in a named volume
  (`genesis_uploads`) mounted at `/app/uploads`, and NGINX proxies `/uploads/*`
  to the backend so uploaded images are reachable from the browser. In
  Kubernetes, `k8s/07-uploads-pvc.yaml` provisions a ReadWriteMany PVC (needs an
  EFS StorageClass) for the same purpose across multiple backend replicas — for
  a more production-durable approach, swap the upload controller to write
  directly to S3 instead (see the comment in that file).

---

## 9. Homepage redesign (design-spec implementation)

The homepage was rebuilt to a specific design spec: 1440px max shell / 1280px
content width, 100px section padding, 20px card radius, 32px grid gaps, a fixed
type scale (H1 64px / H2 42px / H3 28px / body 18px), and an "80% white / 20%
accent" color philosophy with large photography instead of heavy gradients.

**Section order on `/`:** Hero → 3 Program Cards → 4 Latest News Cards →
Featured + 4 Mini Current Affairs Cards → Featured + 3 Small Topper Cards →
4 Resource Cards → 3 Faculty Cards → Events → Success Stories Carousel → CTA → Footer.

- **Global tokens**: `frontend/src/app/globals.css` — `.shell-page` (1440px),
  `.container-page` (1280px), `.section-pad` (100px top/bottom), `.card-radius`
  (20px), `.text-h1/h2/h3/body-lg` (the fixed type scale), and `.accent-bg`/`.accent-text`
  (the single solid accent color — gradients are now reserved for tiny accents only,
  e.g. `.brand-gradient-text` on a logo dot, never full section backgrounds).
- **Header**: `frontend/src/components/Navbar.tsx` rebuilt to spec — 88px height,
  logo left, centered nav (Courses / Current Affairs / Test Series / Results /
  Resources / About Us).
- **New content types** (Phase 3), each with public read endpoints, admin CRUD,
  and a homepage card component:

  | Content | Schema | Public route | Admin route | Card component |
  |---|---|---|---|---|
  | Current affairs | `current_affairs` | `GET /api/current-affairs[/:slug]` | `/api/admin/current-affairs` | `CurrentAffairCards.tsx` |
  | Toppers / results | `toppers` | `GET /api/toppers` | `/api/admin/toppers` | `TopperCards.tsx` |
  | Resources | `resources` | `GET /api/resources` | `/api/admin/resources` | `ResourceCard.tsx` |
  | Events | `events` | `GET /api/events` | `/api/admin/events` | `EventCard.tsx` |

  Schema: `backend/src/db/schema-phase3.sql`. Run `npm run migrate:phase3` then
  `npm run seed:phase3` to create the tables and populate demo content for every
  section (so the homepage isn't empty on first run).
- **Admin UI**: `/admin/content` (`frontend/src/app/admin/content/page.tsx`) —
  a single tabbed page covering all four content types above, each with an
  add-form (including photo upload where relevant, via the same `/api/admin/upload`
  endpoint used by stories) and a list with delete / feature-toggle. Linked from
  the **Homepage content** button on `/admin`.
- **New top-level pages**: `/blog`, `/current-affairs` (+ `/current-affairs/[slug]`),
  `/results`, `/resources` — full listing pages for content that's also teased on
  the homepage, so every "View all" link and nav item resolves to a real page.
- **Photography**: the Hero currently uses a placeholder Unsplash image
  (`frontend/src/components/Hero.tsx`) — replace with a real photo of Genesis
  students/classrooms per the "large photography" spec requirement. Program,
  topper, faculty, and event cards all render a photo if one is uploaded via
  the admin UI, falling back to an initial-letter avatar if not.

---

## 10. Still not built (next candidates)

- **Live class integration** (Zoom/Google Meet): not implemented. The natural
  approach is a `live_sessions` table (course_id, meeting_url, scheduled_at) plus
  either manual links pasted by admin, or the Zoom/Meet API for auto-generated
  meetings — happy to build either path next.
- **Course/student/test admin UI**: courses, students, and the test system still
  have no dedicated admin UI (managed via the API directly) — homepage content
  (stories, current affairs, toppers, resources, events) now does via `/admin/content`
  and `/admin/stories`, but courses/students/tests haven't been brought up to the
  same standard yet.
- **Direct-to-S3 file uploads** for course thumbnails and resource files (the
  resources admin form takes a URL you already host, rather than uploading the
  file itself — only images go through the `/api/admin/upload` endpoint today).

---

## 11. Notes

- `materials.file_url` expects a URL (e.g. an S3 object URL) — wire up direct
  presigned uploads from the admin UI for production use.
- Serve course thumbnails and other static assets through S3 + CloudFront in
  production rather than the app server.
