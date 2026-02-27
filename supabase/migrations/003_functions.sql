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
