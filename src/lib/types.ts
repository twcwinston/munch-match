// Munch Match TypeScript Types

export interface Profile {
  id: string;
  name: string | null;
  household_id: string | null;
  dietary_preferences: string[];
  push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Household {
  id: string;
  code: string;
  created_by: string | null;
  created_at: string;
  max_members: number;
}

export interface HouseholdMember {
  id: string;
  name: string | null;
  dietary_preferences: string[];
}

export interface Session {
  id: string;
  household_id: string;
  started_by: string;
  started_at: string;
  status: 'active' | 'completed' | 'expired';
  match_meal_id: string | null;
  completed_at: string | null;
}

export interface Meal {
  id: string;
  name: string;
  photo_url: string | null;
  cuisine: string;
  dietary_tags: string[];
  prep_type: 'homemade' | 'takeout' | 'either';
  is_active: boolean;
  created_at: string;
}

export interface Swipe {
  id: string;
  session_id: string;
  user_id: string;
  meal_id: string;
  direction: 'left' | 'right' | 'superlike' | 'skip';
  swiped_at: string;
}

export const DIETARY_OPTIONS = [
  { id: 'vegetarian', label: '🥬 Vegetarian', emoji: '🥬' },
  { id: 'vegan', label: '🌱 Vegan', emoji: '🌱' },
  { id: 'halal', label: '🍖 Halal', emoji: '🍖' },
  { id: 'kosher', label: '✡️ Kosher', emoji: '✡️' },
  { id: 'gluten-free', label: '🌾 Gluten Free', emoji: '🌾' },
  { id: 'dairy-free', label: '🥛 Dairy Free', emoji: '🥛' },
  { id: 'keto', label: '🥑 Keto', emoji: '🥑' },
  { id: 'spicy', label: '🌶️ Loves Spicy', emoji: '🌶️' },
  { id: 'none', label: '🍽️ No Restrictions', emoji: '🍽️' },
] as const;

export type DietaryPreference = typeof DIETARY_OPTIONS[number]['id'];
