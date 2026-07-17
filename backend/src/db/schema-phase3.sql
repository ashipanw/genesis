-- Genesis Coaching Institute — Phase 3 additions
-- Current affairs, toppers (results), downloadable resources, events
-- Run via: node src/db/migrate-phase3.js

CREATE TABLE IF NOT EXISTS current_affairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) UNIQUE NOT NULL,
  summary VARCHAR(400),
  content TEXT,
  cover_image_url TEXT,
  category VARCHAR(100) DEFAULT 'National',
  is_featured BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  published_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS toppers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name VARCHAR(150) NOT NULL,
  photo_url TEXT,
  exam_name VARCHAR(150) NOT NULL,
  rank VARCHAR(50),
  year INT,
  quote TEXT,
  course_name VARCHAR(200),
  is_featured BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description VARCHAR(400),
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  resource_type VARCHAR(30) DEFAULT 'pdf' CHECK (resource_type IN ('pdf','doc','video','link')),
  category VARCHAR(100),
  download_count INT DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description VARCHAR(400),
  cover_image_url TEXT,
  event_date TIMESTAMP NOT NULL,
  location VARCHAR(200),
  is_published BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_current_affairs_published ON current_affairs(is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_toppers_published ON toppers(is_published);
CREATE INDEX IF NOT EXISTS idx_resources_published ON resources(is_published);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
