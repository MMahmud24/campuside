-- =============================================================
-- CampusSide — Run this in Supabase Dashboard > SQL Editor
-- =============================================================

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- USERS (mirrors Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  university TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  rating_avg NUMERIC(2,1) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- GIG POSTS
CREATE TABLE IF NOT EXISTS gig_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  pay_amount NUMERIC(8,2) NOT NULL,
  location TEXT,
  deadline TIMESTAMPTZ,
  status TEXT DEFAULT 'open',
  accepted_applicant_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- GIG APPLICATIONS
CREATE TABLE IF NOT EXISTS gig_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID REFERENCES gig_posts(id) ON DELETE CASCADE,
  applicant_id UUID REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(gig_id, applicant_id)
);

-- MARKETPLACE LISTINGS
CREATE TABLE IF NOT EXISTS marketplace_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(8,2) NOT NULL,
  condition TEXT NOT NULL,
  category TEXT NOT NULL,
  images TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Full-text search index on listings
CREATE INDEX IF NOT EXISTS listings_search_idx ON marketplace_listings
USING gin(to_tsvector('english', title || ' ' || description));

-- THREADS
CREATE TABLE IF NOT EXISTS threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_a_id UUID REFERENCES users(id),
  participant_b_id UUID REFERENCES users(id),
  listing_id UUID REFERENCES marketplace_listings(id),
  gig_id UUID REFERENCES gig_posts(id),
  last_message_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- MESSAGES
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES threads(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id),
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RATINGS
CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rater_id UUID REFERENCES users(id),
  ratee_id UUID REFERENCES users(id),
  gig_id UUID REFERENCES gig_posts(id),
  listing_id UUID REFERENCES marketplace_listings(id),
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  review TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- REPORTS
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES users(id),
  reported_user_id UUID REFERENCES users(id),
  listing_id UUID REFERENCES marketplace_listings(id),
  gig_id UUID REFERENCES gig_posts(id),
  reason TEXT NOT NULL,
  details TEXT,
  reviewed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE gig_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gig_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- USERS policies
CREATE POLICY "Users can read all profiles" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Service role can insert users" ON users FOR INSERT WITH CHECK (true);

-- GIG POSTS policies
CREATE POLICY "Anyone can read open gigs" ON gig_posts FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert gigs" ON gig_posts FOR INSERT WITH CHECK (auth.uid() = poster_id);
CREATE POLICY "Only poster can update their gig" ON gig_posts FOR UPDATE USING (auth.uid() = poster_id);

-- GIG APPLICATIONS policies
CREATE POLICY "Applicant sees own, poster sees all for their gig" ON gig_applications
  FOR SELECT USING (
    auth.uid() = applicant_id OR
    auth.uid() = (SELECT poster_id FROM gig_posts WHERE id = gig_id)
  );
CREATE POLICY "Authenticated users can apply" ON gig_applications
  FOR INSERT WITH CHECK (auth.uid() = applicant_id);
CREATE POLICY "Poster can update application status" ON gig_applications
  FOR UPDATE USING (
    auth.uid() = (SELECT poster_id FROM gig_posts WHERE id = gig_id)
  );

-- MARKETPLACE LISTINGS policies
CREATE POLICY "Anyone can read available listings" ON marketplace_listings
  FOR SELECT USING (status != 'removed');
CREATE POLICY "Sellers can insert listings" ON marketplace_listings
  FOR INSERT WITH CHECK (auth.uid() = seller_id);
CREATE POLICY "Sellers can update own listings" ON marketplace_listings
  FOR UPDATE USING (auth.uid() = seller_id);

-- THREADS policies
CREATE POLICY "Participants can read their threads" ON threads
  FOR SELECT USING (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);
CREATE POLICY "Authenticated can create threads" ON threads
  FOR INSERT WITH CHECK (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

-- MESSAGES policies
CREATE POLICY "Thread participants can read messages" ON messages
  FOR SELECT USING (
    thread_id IN (
      SELECT id FROM threads
      WHERE participant_a_id = auth.uid() OR participant_b_id = auth.uid()
    )
  );
CREATE POLICY "Sender can insert messages" ON messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Recipients can mark as read" ON messages
  FOR UPDATE USING (
    thread_id IN (
      SELECT id FROM threads
      WHERE participant_a_id = auth.uid() OR participant_b_id = auth.uid()
    )
  );

-- RATINGS policies
CREATE POLICY "Anyone can read ratings" ON ratings FOR SELECT USING (true);
CREATE POLICY "Authenticated can insert ratings" ON ratings FOR INSERT WITH CHECK (auth.uid() = rater_id);

-- REPORTS policies
CREATE POLICY "Reporters can insert" ON reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Service role can read all reports" ON reports FOR SELECT USING (true);

-- =============================================================
-- STORAGE BUCKETS
-- Run these in Supabase Dashboard > Storage after creating the tables
-- (or use the Storage UI)
-- =============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('listings', 'listings', true);
