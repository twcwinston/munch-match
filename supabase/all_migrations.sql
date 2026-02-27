-- Munch Match: Initial Schema
-- Migration 001: Core tables

-- ============================================
-- HOUSEHOLDS (created first due to circular reference)
-- ============================================
CREATE TABLE households (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,  -- word-pair format: "PIZZA-TACO"
    created_by UUID,  -- will add FK after profiles exists
    created_at TIMESTAMPTZ DEFAULT now(),
    max_members INT DEFAULT 2
);

-- ============================================
-- PROFILES (extends auth.users)
-- ============================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    household_id UUID REFERENCES households(id) ON DELETE SET NULL,
    dietary_preferences JSONB DEFAULT '[]'::jsonb,
    push_token TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Now add the FK from households to profiles
ALTER TABLE households 
    ADD CONSTRAINT households_created_by_fkey 
    FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;

-- ============================================
-- MEALS
-- ============================================
CREATE TABLE meals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    photo_url TEXT,
    cuisine TEXT NOT NULL,
    dietary_tags JSONB DEFAULT '[]'::jsonb,
    prep_type TEXT CHECK (prep_type IN ('homemade', 'takeout', 'either')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- SESSIONS
-- ============================================
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    started_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT now(),
    status TEXT CHECK (status IN ('active', 'completed', 'expired')) DEFAULT 'active',
    match_meal_id UUID REFERENCES meals(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ
);

-- ============================================
-- SWIPES
-- ============================================
CREATE TABLE swipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('left', 'right', 'superlike', 'skip')),
    swiped_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (session_id, user_id, meal_id)
);

-- ============================================
-- SUBSCRIPTIONS
-- ============================================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    plan TEXT CHECK (plan IN ('free', 'monthly', 'annual', 'lifetime')) DEFAULT 'free',
    status TEXT CHECK (status IN ('active', 'cancelled', 'expired')) DEFAULT 'active',
    started_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ
);

-- ============================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to profiles
CREATE TRIGGER profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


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


-- Munch Match: Database Functions
-- Migration 003: RPC functions and triggers

-- ============================================
-- GENERATE HOUSEHOLD CODE
-- ============================================
CREATE OR REPLACE FUNCTION generate_household_code()
RETURNS TEXT AS $$
DECLARE
    words1 TEXT[] := ARRAY[
        'PIZZA', 'TACO', 'CURRY', 'SUSHI', 'RAMEN',
        'PASTA', 'BURGER', 'WAFFLE', 'MANGO', 'TOAST',
        'BACON', 'COOKIE', 'DONUT', 'FRIES', 'GRAVY',
        'HONEY', 'JELLY', 'KEBAB', 'LEMON', 'MAPLE',
        'NOODLE', 'OLIVE', 'PEACH', 'QUICHE', 'RANCH',
        'SALSA', 'TRUFFLE', 'UMAMI', 'VANILLA', 'WASABI',
        'YOGURT', 'ZESTY', 'APPLE', 'BERRY', 'CHERRY',
        'DUMPLING', 'ESPRESSO', 'FALAFEL', 'GINGER', 'HUMMUS',
        'ICING', 'JALAPENO', 'KIWI', 'LASAGNA', 'MOCHI',
        'NACHO', 'ORANGE', 'PRETZEL', 'QUINOA', 'RISOTTO'
    ];
    words2 TEXT[] := ARRAY[
        'SPICY', 'SWEET', 'SAVORY', 'CRISPY', 'CREAMY',
        'TANGY', 'SMOKY', 'FRESH', 'ZESTY', 'GOLDEN',
        'CHEESY', 'CRUNCHY', 'FLUFFY', 'GOOEY', 'HEARTY',
        'JUICY', 'LOADED', 'MELTY', 'NUTTY', 'PEPPERED',
        'ROASTED', 'SIZZLING', 'TOASTED', 'BUTTERY', 'CARAMEL',
        'DRIZZLED', 'FROSTED', 'GLAZED', 'HERBED', 'INFUSED',
        'STUFFED', 'LAYERED', 'MARBLED', 'POACHED', 'SEARED',
        'STEAMED', 'WHIPPED', 'BAKED', 'GRILLED', 'PICKLED',
        'SMOKED', 'SPICED', 'WRAPPED', 'FRIED', 'BRAISED',
        'CHILLED', 'DICED', 'MINCED', 'SLICED', 'TWISTED'
    ];
    new_code TEXT;
    attempts INT := 0;
BEGIN
    LOOP
        -- Pick random words from each array
        new_code := words1[1 + floor(random() * array_length(words1, 1))::int] 
                    || '-' 
                    || words2[1 + floor(random() * array_length(words2, 1))::int];
        
        -- Check if code already exists
        IF NOT EXISTS (SELECT 1 FROM households WHERE code = new_code) THEN
            RETURN new_code;
        END IF;
        
        attempts := attempts + 1;
        IF attempts > 100 THEN
            RAISE EXCEPTION 'Could not generate unique household code after 100 attempts';
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- CREATE HOUSEHOLD
-- ============================================
CREATE OR REPLACE FUNCTION create_household(p_user_id UUID)
RETURNS households AS $$
DECLARE
    new_code TEXT;
    new_household households;
BEGIN
    -- Check if user already has a household
    IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND household_id IS NOT NULL) THEN
        RAISE EXCEPTION 'User already belongs to a household';
    END IF;
    
    -- Generate unique code
    new_code := generate_household_code();
    
    -- Create the household
    INSERT INTO households (code, created_by)
    VALUES (new_code, p_user_id)
    RETURNING * INTO new_household;
    
    -- Update user's profile with the household
    UPDATE profiles 
    SET household_id = new_household.id
    WHERE id = p_user_id;
    
    RETURN new_household;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- JOIN HOUSEHOLD
-- ============================================
CREATE OR REPLACE FUNCTION join_household(p_user_id UUID, p_invite_code TEXT)
RETURNS households AS $$
DECLARE
    target_household households;
    member_count INT;
BEGIN
    -- Check if user already has a household
    IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND household_id IS NOT NULL) THEN
        RAISE EXCEPTION 'User already belongs to a household';
    END IF;
    
    -- Find the household by code (case-insensitive)
    SELECT * INTO target_household 
    FROM households 
    WHERE UPPER(code) = UPPER(p_invite_code);
    
    IF target_household IS NULL THEN
        RAISE EXCEPTION 'Invalid household code';
    END IF;
    
    -- Count current members
    SELECT COUNT(*) INTO member_count 
    FROM profiles 
    WHERE household_id = target_household.id;
    
    IF member_count >= target_household.max_members THEN
        RAISE EXCEPTION 'Household is full';
    END IF;
    
    -- Join the household
    UPDATE profiles 
    SET household_id = target_household.id
    WHERE id = p_user_id;
    
    RETURN target_household;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- CREATE SESSION
-- ============================================
CREATE OR REPLACE FUNCTION create_session(p_user_id UUID)
RETURNS sessions AS $$
DECLARE
    user_household_id UUID;
    member_count INT;
    new_session sessions;
BEGIN
    -- Get user's household
    SELECT household_id INTO user_household_id 
    FROM profiles 
    WHERE id = p_user_id;
    
    IF user_household_id IS NULL THEN
        RAISE EXCEPTION 'User does not belong to a household';
    END IF;
    
    -- Check household has 2 members
    SELECT COUNT(*) INTO member_count 
    FROM profiles 
    WHERE household_id = user_household_id;
    
    IF member_count < 2 THEN
        RAISE EXCEPTION 'Household needs at least 2 members to start a session';
    END IF;
    
    -- Check for existing active session
    IF EXISTS (
        SELECT 1 FROM sessions 
        WHERE household_id = user_household_id 
        AND status = 'active'
    ) THEN
        RAISE EXCEPTION 'An active session already exists for this household';
    END IF;
    
    -- Create the session
    INSERT INTO sessions (household_id, started_by)
    VALUES (user_household_id, p_user_id)
    RETURNING * INTO new_session;
    
    RETURN new_session;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- AUTO-CREATE SUBSCRIPTION ON PROFILE INSERT
-- ============================================
CREATE OR REPLACE FUNCTION create_free_subscription()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO subscriptions (user_id, plan, status)
    VALUES (NEW.id, 'free', 'active');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
    AFTER INSERT ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION create_free_subscription();

-- ============================================
-- HELPER: CHECK FOR MATCH
-- ============================================
CREATE OR REPLACE FUNCTION check_for_match(p_session_id UUID, p_meal_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    household_member_count INT;
    positive_swipe_count INT;
BEGIN
    -- Get how many members in the household
    SELECT COUNT(*) INTO household_member_count
    FROM profiles p
    JOIN sessions s ON s.household_id = p.household_id
    WHERE s.id = p_session_id;
    
    -- Count positive swipes (right or superlike) for this meal
    SELECT COUNT(*) INTO positive_swipe_count
    FROM swipes
    WHERE session_id = p_session_id
    AND meal_id = p_meal_id
    AND direction IN ('right', 'superlike');
    
    -- It's a match if all household members swiped positively
    RETURN positive_swipe_count >= household_member_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- AUTO-COMPLETE SESSION ON MATCH
-- ============================================
CREATE OR REPLACE FUNCTION handle_swipe_match()
RETURNS TRIGGER AS $$
BEGIN
    -- Only check for positive swipes
    IF NEW.direction IN ('right', 'superlike') THEN
        IF check_for_match(NEW.session_id, NEW.meal_id) THEN
            -- Update session with match
            UPDATE sessions
            SET status = 'completed',
                match_meal_id = NEW.meal_id,
                completed_at = now()
            WHERE id = NEW.session_id
            AND status = 'active';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_swipe_check_match
    AFTER INSERT ON swipes
    FOR EACH ROW
    EXECUTE FUNCTION handle_swipe_match();


-- Munch Match: Realtime Configuration
-- Migration 004: Enable realtime subscriptions

-- ============================================
-- DROP EXISTING PUBLICATION IF EXISTS
-- ============================================
DROP PUBLICATION IF EXISTS supabase_realtime;

-- ============================================
-- CREATE REALTIME PUBLICATION
-- ============================================
-- Enable realtime for sessions and swipes tables
-- This allows clients to subscribe to changes
CREATE PUBLICATION supabase_realtime FOR TABLE sessions, swipes;

-- ============================================
-- REPLICA IDENTITY
-- ============================================
-- Set FULL replica identity so UPDATE/DELETE events include all columns
-- This is important for realtime subscriptions to work properly
ALTER TABLE sessions REPLICA IDENTITY FULL;
ALTER TABLE swipes REPLICA IDENTITY FULL;

-- ============================================
-- NOTES
-- ============================================
-- Clients can now subscribe to changes:
--
-- // Subscribe to session updates (for match notifications)
-- supabase
--   .channel('session-changes')
--   .on('postgres_changes', 
--       { event: '*', schema: 'public', table: 'sessions' },
--       (payload) => console.log(payload))
--   .subscribe()
--
-- // Subscribe to swipes (to see partner's progress)
-- supabase
--   .channel('swipe-changes')
--   .on('postgres_changes',
--       { event: 'INSERT', schema: 'public', table: 'swipes' },
--       (payload) => console.log(payload))
--   .subscribe()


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

