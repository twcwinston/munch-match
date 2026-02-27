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
