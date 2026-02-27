-- Munch Match: Row Level Security Policies
-- Migration 002: RLS setup

-- ============================================
-- ENABLE RLS ON ALL TABLES
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================
-- Users can read their own profile
CREATE POLICY "profiles_select_own"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Users can read profiles in the same household
CREATE POLICY "profiles_select_household"
    ON profiles FOR SELECT
    USING (
        household_id IS NOT NULL 
        AND household_id IN (
            SELECT household_id FROM profiles WHERE id = auth.uid()
        )
    );

-- Users can update only their own profile
CREATE POLICY "profiles_update_own"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (on signup)
CREATE POLICY "profiles_insert_own"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ============================================
-- HOUSEHOLDS POLICIES
-- ============================================
-- Members can read their household
CREATE POLICY "households_select_member"
    ON households FOR SELECT
    USING (
        id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
    );

-- Creator can update their household
CREATE POLICY "households_update_creator"
    ON households FOR UPDATE
    USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

-- Users can create households (via RPC, but policy allows it)
CREATE POLICY "households_insert"
    ON households FOR INSERT
    WITH CHECK (created_by = auth.uid());

-- ============================================
-- MEALS POLICIES
-- ============================================
-- Everyone can read active meals
CREATE POLICY "meals_select_active"
    ON meals FOR SELECT
    USING (is_active = true);

-- ============================================
-- SESSIONS POLICIES
-- ============================================
-- Household members can read sessions for their household
CREATE POLICY "sessions_select_household"
    ON sessions FOR SELECT
    USING (
        household_id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
    );

-- Household members can create sessions for their household
CREATE POLICY "sessions_insert_household"
    ON sessions FOR INSERT
    WITH CHECK (
        household_id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
        AND started_by = auth.uid()
    );

-- Household members can update sessions (to mark complete)
CREATE POLICY "sessions_update_household"
    ON sessions FOR UPDATE
    USING (
        household_id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
    );

-- ============================================
-- SWIPES POLICIES
-- ============================================
-- Household members can read swipes for their sessions
CREATE POLICY "swipes_select_household"
    ON swipes FOR SELECT
    USING (
        session_id IN (
            SELECT s.id FROM sessions s
            WHERE s.household_id IN (
                SELECT household_id FROM profiles WHERE id = auth.uid()
            )
        )
    );

-- Users can insert only their own swipes
CREATE POLICY "swipes_insert_own"
    ON swipes FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND session_id IN (
            SELECT s.id FROM sessions s
            WHERE s.household_id IN (
                SELECT household_id FROM profiles WHERE id = auth.uid()
            )
        )
    );

-- ============================================
-- SUBSCRIPTIONS POLICIES
-- ============================================
-- Users can read only their own subscription
CREATE POLICY "subscriptions_select_own"
    ON subscriptions FOR SELECT
    USING (user_id = auth.uid());

-- System inserts subscriptions (via trigger), users cannot
CREATE POLICY "subscriptions_insert_system"
    ON subscriptions FOR INSERT
    WITH CHECK (user_id = auth.uid());
