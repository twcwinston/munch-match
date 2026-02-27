import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Session, Swipe, Meal } from '../lib/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface PartnerSwipe {
  mealId: string;
  direction: 'left' | 'right' | 'superlike' | 'skip';
}

interface UseSessionReturn {
  session: Session | null;
  meals: Meal[];
  currentIndex: number;
  loading: boolean;
  error: string | null;
  isPartnerSwiping: boolean;
  partnerSwipes: Map<string, PartnerSwipe>;
  matchedMeal: Meal | null;
  startSession: () => Promise<Session | null>;
  recordSwipe: (mealId: string, direction: 'left' | 'right' | 'superlike' | 'skip') => Promise<Meal | null>;
  endSession: () => Promise<void>;
  checkForMatch: (mealId: string) => boolean;
  getTopPicks: () => Meal[];
}

// Get meals swiped in last N days to deprioritize
const RECENCY_DAYS = 3;

export function useSession(): UseSessionReturn {
  const { user, profile, household, householdMembers } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPartnerSwiping, setIsPartnerSwiping] = useState(false);
  const [partnerSwipes, setPartnerSwipes] = useState<Map<string, PartnerSwipe>>(new Map());
  const [matchedMeal, setMatchedMeal] = useState<Meal | null>(null);
  const [mySwipes, setMySwipes] = useState<Map<string, string>>(new Map()); // mealId -> direction
  
  const swipeChannelRef = useRef<RealtimeChannel | null>(null);
  const sessionChannelRef = useRef<RealtimeChannel | null>(null);

  // Get the partner's user ID
  const partnerId = householdMembers.find(m => m.id !== user?.id)?.id;

  // Clean up realtime subscriptions
  const cleanupSubscriptions = useCallback(() => {
    if (swipeChannelRef.current) {
      supabase.removeChannel(swipeChannelRef.current);
      swipeChannelRef.current = null;
    }
    if (sessionChannelRef.current) {
      supabase.removeChannel(sessionChannelRef.current);
      sessionChannelRef.current = null;
    }
  }, []);

  // Check if a meal is a match (both swiped right)
  const checkForMatch = useCallback((mealId: string): boolean => {
    const mySwipe = mySwipes.get(mealId);
    const partnerSwipe = partnerSwipes.get(mealId);
    
    if (!mySwipe || !partnerSwipe) return false;
    
    const myPositive = mySwipe === 'right' || mySwipe === 'superlike';
    const partnerPositive = partnerSwipe.direction === 'right' || partnerSwipe.direction === 'superlike';
    
    return myPositive && partnerPositive;
  }, [mySwipes, partnerSwipes]);

  // Get top picks - meals where at least one person liked it
  const getTopPicks = useCallback((): Meal[] => {
    const picks: Meal[] = [];
    
    meals.forEach(meal => {
      const mySwipe = mySwipes.get(meal.id);
      const partnerSwipe = partnerSwipes.get(meal.id);
      
      const myPositive = mySwipe === 'right' || mySwipe === 'superlike';
      const partnerPositive = partnerSwipe?.direction === 'right' || partnerSwipe?.direction === 'superlike';
      
      // Include if at least one person liked it
      if (myPositive || partnerPositive) {
        picks.push(meal);
      }
    });
    
    return picks.slice(0, 5); // Top 5
  }, [meals, mySwipes, partnerSwipes]);

  // Set up realtime subscriptions for a session
  const setupRealtimeSubscriptions = useCallback((sessionId: string) => {
    if (!user?.id || !partnerId) return;

    // Subscribe to swipes table for partner's swipes
    const swipeChannel = supabase
      .channel(`swipes-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'swipes',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const swipe = payload.new as Swipe;
          
          // Only track partner's swipes
          if (swipe.user_id === partnerId) {
            setIsPartnerSwiping(true);
            setPartnerSwipes(prev => {
              const updated = new Map(prev);
              updated.set(swipe.meal_id, {
                mealId: swipe.meal_id,
                direction: swipe.direction,
              });
              return updated;
            });
          }
        }
      )
      .subscribe();

    swipeChannelRef.current = swipeChannel;

    // Subscribe to session updates (for match detection)
    const sessionChannel = supabase
      .channel(`session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'sessions',
          filter: `id=eq.${sessionId}`,
        },
        async (payload) => {
          const updatedSession = payload.new as Session;
          
          if (updatedSession.status === 'completed' && updatedSession.match_meal_id) {
            // A match was found!
            setSession(updatedSession);
            
            // Fetch the matched meal
            const { data: mealData } = await supabase
              .from('meals')
              .select('*')
              .eq('id', updatedSession.match_meal_id)
              .single();
            
            if (mealData) {
              setMatchedMeal(mealData as Meal);
            }
          }
        }
      )
      .subscribe();

    sessionChannelRef.current = sessionChannel;
  }, [user?.id, partnerId]);

  // Fetch meals filtered by dietary preferences
  const fetchMeals = useCallback(async (): Promise<Meal[]> => {
    if (!household?.id || !profile) return [];

    // Get recent swipes to deprioritize
    const recentDate = new Date();
    recentDate.setDate(recentDate.getDate() - RECENCY_DAYS);

    const { data: recentSwipes } = await supabase
      .from('swipes')
      .select('meal_id')
      .eq('user_id', user?.id)
      .gte('swiped_at', recentDate.toISOString());

    const recentMealIds = new Set((recentSwipes || []).map(s => s.meal_id));

    // Build the dietary filter
    // If user has preferences, filter meals that match those preferences
    // Special case: 'none' means no restrictions
    const dietaryPrefs = profile.dietary_preferences || [];
    const hasNoRestrictions = dietaryPrefs.includes('none') || dietaryPrefs.length === 0;

    let query = supabase
      .from('meals')
      .select('*')
      .eq('is_active', true);

    // Get all active meals
    const { data: allMeals, error: mealsError } = await query;

    if (mealsError || !allMeals) {
      console.error('Error fetching meals:', mealsError);
      return [];
    }

    // Filter and sort meals
    let filteredMeals = allMeals as Meal[];

    // If user has dietary restrictions, filter meals
    if (!hasNoRestrictions) {
      filteredMeals = filteredMeals.filter(meal => {
        const mealTags = meal.dietary_tags || [];
        
        // Meal is suitable if it has no tags (generic) or matches user preferences
        if (mealTags.length === 0) return true;
        
        // Check if meal's tags are compatible with user's preferences
        // For restrictive diets (vegan, vegetarian, halal, kosher, gluten-free, dairy-free, keto)
        // the meal must have the tag
        const restrictiveDiets = ['vegan', 'vegetarian', 'halal', 'kosher', 'gluten-free', 'dairy-free', 'keto'];
        
        for (const pref of dietaryPrefs) {
          if (restrictiveDiets.includes(pref)) {
            // User requires this diet - meal must have it
            if (!mealTags.includes(pref)) {
              // Check for compatible tags (e.g., vegan includes vegetarian)
              if (pref === 'vegetarian' && !mealTags.includes('vegan') && !mealTags.includes('vegetarian')) {
                return false;
              }
              if (pref === 'vegan' && !mealTags.includes('vegan')) {
                return false;
              }
              // For other restrictive diets, meal must explicitly have the tag or no tags
              if (!['vegetarian', 'vegan'].includes(pref) && mealTags.length > 0 && !mealTags.includes(pref)) {
                // Only exclude if meal has incompatible tags
              }
            }
          }
        }
        
        return true;
      });
    }

    // Shuffle meals and deprioritize recent ones
    const shuffled = filteredMeals.sort(() => Math.random() - 0.5);
    
    // Sort: non-recent meals first
    const sorted = shuffled.sort((a, b) => {
      const aRecent = recentMealIds.has(a.id) ? 1 : 0;
      const bRecent = recentMealIds.has(b.id) ? 1 : 0;
      return aRecent - bRecent;
    });

    return sorted;
  }, [household?.id, profile, user?.id]);

  // Start a new swiping session
  const startSession = useCallback(async (): Promise<Session | null> => {
    if (!user?.id || !household?.id) {
      setError('You must be in a household to start a session');
      return null;
    }

    setLoading(true);
    setError(null);
    setMatchedMeal(null);
    setPartnerSwipes(new Map());
    setMySwipes(new Map());

    try {
      // Clean up any existing subscriptions
      cleanupSubscriptions();

      // Check for existing active session
      const { data: existingSession } = await supabase
        .from('sessions')
        .select('*')
        .eq('household_id', household.id)
        .eq('status', 'active')
        .single();

      let activeSession: Session;

      if (existingSession) {
        // Join existing session
        activeSession = existingSession as Session;
        
        // Load existing swipes
        const { data: existingSwipes } = await supabase
          .from('swipes')
          .select('*')
          .eq('session_id', activeSession.id);

        if (existingSwipes) {
          const myExistingSwipes = new Map<string, string>();
          const partnerExistingSwipes = new Map<string, PartnerSwipe>();

          existingSwipes.forEach((swipe: Swipe) => {
            if (swipe.user_id === user.id) {
              myExistingSwipes.set(swipe.meal_id, swipe.direction);
            } else if (swipe.user_id === partnerId) {
              partnerExistingSwipes.set(swipe.meal_id, {
                mealId: swipe.meal_id,
                direction: swipe.direction,
              });
              setIsPartnerSwiping(true);
            }
          });

          setMySwipes(myExistingSwipes);
          setPartnerSwipes(partnerExistingSwipes);
        }
      } else {
        // Create new session via RPC
        const { data: newSession, error: sessionError } = await supabase
          .rpc('create_session', { p_user_id: user.id });

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        activeSession = newSession as Session;
      }

      // Fetch meals
      const fetchedMeals = await fetchMeals();
      
      // Filter out meals already swiped by current user
      const unswipedMeals = fetchedMeals.filter(meal => !mySwipes.has(meal.id));

      setSession(activeSession);
      setMeals(fetchedMeals);
      setCurrentIndex(fetchedMeals.findIndex(m => !mySwipes.has(m.id)) || 0);

      // Set up realtime subscriptions
      setupRealtimeSubscriptions(activeSession.id);

      return activeSession;
    } catch (err: any) {
      const message = err.message || 'Failed to start session';
      setError(message);
      console.error('startSession error:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [user?.id, household?.id, partnerId, fetchMeals, cleanupSubscriptions, setupRealtimeSubscriptions, mySwipes]);

  // Record a swipe
  const recordSwipe = useCallback(async (
    mealId: string,
    direction: 'left' | 'right' | 'superlike' | 'skip'
  ): Promise<Meal | null> => {
    if (!session || !user?.id) {
      return null;
    }

    try {
      // Record the swipe
      const { error: swipeError } = await supabase
        .from('swipes')
        .insert({
          session_id: session.id,
          user_id: user.id,
          meal_id: mealId,
          direction,
        });

      if (swipeError) {
        // Ignore unique constraint errors (already swiped)
        if (!swipeError.message.includes('unique')) {
          throw swipeError;
        }
      }

      // Update local state
      setMySwipes(prev => {
        const updated = new Map(prev);
        updated.set(mealId, direction);
        return updated;
      });

      // Move to next card
      setCurrentIndex(prev => prev + 1);

      // Check for match (the database trigger handles this, but we check locally too)
      const isPositive = direction === 'right' || direction === 'superlike';
      const partnerSwipe = partnerSwipes.get(mealId);
      const partnerPositive = partnerSwipe?.direction === 'right' || partnerSwipe?.direction === 'superlike';

      if (isPositive && partnerPositive) {
        // It's a match! The database trigger will update the session
        const matchedMealData = meals.find(m => m.id === mealId);
        if (matchedMealData) {
          setMatchedMeal(matchedMealData);
          return matchedMealData;
        }
      }

      return null;
    } catch (err: any) {
      console.error('recordSwipe error:', err);
      setError(err.message || 'Failed to record swipe');
      return null;
    }
  }, [session, user?.id, partnerSwipes, meals]);

  // End the current session
  const endSession = useCallback(async () => {
    if (!session) return;

    try {
      // Update session status
      await supabase
        .from('sessions')
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      // Clean up
      cleanupSubscriptions();
      setSession(null);
      setMeals([]);
      setCurrentIndex(0);
      setPartnerSwipes(new Map());
      setMySwipes(new Map());
      setMatchedMeal(null);
      setIsPartnerSwiping(false);
    } catch (err: any) {
      console.error('endSession error:', err);
      setError(err.message || 'Failed to end session');
    }
  }, [session, cleanupSubscriptions]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      cleanupSubscriptions();
    };
  }, [cleanupSubscriptions]);

  return {
    session,
    meals,
    currentIndex,
    loading,
    error,
    isPartnerSwiping,
    partnerSwipes,
    matchedMeal,
    startSession,
    recordSwipe,
    endSession,
    checkForMatch,
    getTopPicks,
  };
}

export default useSession;
