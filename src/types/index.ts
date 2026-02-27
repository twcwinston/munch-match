// Database schema types for Munch Match

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  dietary_preferences: string[];
  created_at: string;
  updated_at: string;
}

export interface Household {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  user_id: string;
  role: 'owner' | 'member';
  joined_at: string;
}

export interface Meal {
  id: string;
  name: string;
  description?: string;
  cuisine: string;
  tags: string[];
  image_url?: string;
  dietary_flags: string[];
  created_at: string;
}

export interface Session {
  id: string;
  household_id: string;
  status: 'active' | 'completed' | 'cancelled';
  created_at: string;
  completed_at?: string;
}

export interface Swipe {
  id: string;
  session_id: string;
  user_id: string;
  meal_id: string;
  direction: 'left' | 'right' | 'super';
  created_at: string;
}

export interface Match {
  id: string;
  session_id: string;
  meal_id: string;
  matched_at: string;
}

// App-specific types
export interface SwipeableMeal extends Meal {
  // Additional fields for swipe interface
}

export interface SessionWithMatches extends Session {
  matches: Match[];
  meal_count: number;
}
