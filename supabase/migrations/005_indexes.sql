-- Munch Match: Performance Indexes
-- Migration 005: Database indexes for common queries

-- ============================================
-- HOUSEHOLDS INDEXES
-- ============================================
-- Fast lookup by invite code (for join_household)
CREATE INDEX idx_households_code ON households(code);

-- ============================================
-- SESSIONS INDEXES
-- ============================================
-- Find active sessions for a household
CREATE INDEX idx_sessions_household_status ON sessions(household_id, status);

-- Find sessions by status (for cleanup jobs)
CREATE INDEX idx_sessions_status ON sessions(status) WHERE status = 'active';

-- ============================================
-- SWIPES INDEXES
-- ============================================
-- Check for matches (session + meal + direction)
CREATE INDEX idx_swipes_session_meal_direction ON swipes(session_id, meal_id, direction);

-- Get all swipes for a session
CREATE INDEX idx_swipes_session ON swipes(session_id);

-- Get user's swipes in a session
CREATE INDEX idx_swipes_session_user ON swipes(session_id, user_id);

-- ============================================
-- PROFILES INDEXES
-- ============================================
-- Find all members of a household
CREATE INDEX idx_profiles_household ON profiles(household_id);

-- ============================================
-- MEALS INDEXES
-- ============================================
-- Filter meals by cuisine and active status
CREATE INDEX idx_meals_cuisine_active ON meals(cuisine, is_active);

-- Filter by dietary tags (GIN index for JSONB containment queries)
CREATE INDEX idx_meals_dietary_tags ON meals USING GIN (dietary_tags);

-- Active meals only (partial index)
CREATE INDEX idx_meals_active ON meals(id) WHERE is_active = true;

-- ============================================
-- SUBSCRIPTIONS INDEXES
-- ============================================
-- Fast lookup by user
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);

-- Find expiring subscriptions (for renewal reminders)
CREATE INDEX idx_subscriptions_expires ON subscriptions(expires_at) 
WHERE status = 'active' AND expires_at IS NOT NULL;
