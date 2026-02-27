import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import type { Household, HouseholdMember, Session, Meal } from '../lib/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface MatchHistory {
  id: string;
  meal: Meal;
  matchedAt: string;
  sessionId: string;
}

interface UseHouseholdReturn {
  household: Household | null;
  members: HouseholdMember[];
  partner: HouseholdMember | null;
  loading: boolean;
  error: string | null;
  activeSession: Session | null;
  isPartnerInSession: boolean;
  matchHistory: MatchHistory[];
  refreshHousehold: () => Promise<void>;
  fetchMatchHistory: () => Promise<void>;
  checkActiveSession: () => Promise<Session | null>;
}

export function useHousehold(): UseHouseholdReturn {
  const { user, household: authHousehold, householdMembers: authMembers, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [isPartnerInSession, setIsPartnerInSession] = useState(false);
  const [matchHistory, setMatchHistory] = useState<MatchHistory[]>([]);
  
  const sessionChannelRef = useRef<RealtimeChannel | null>(null);

  // Get partner from auth members
  const partner = authMembers.find(m => m.id !== user?.id) || null;

  // Clean up subscriptions
  const cleanupSubscriptions = useCallback(() => {
    if (sessionChannelRef.current) {
      supabase.removeChannel(sessionChannelRef.current);
      sessionChannelRef.current = null;
    }
  }, []);

  // Refresh household data
  const refreshHousehold = useCallback(async () => {
    await refreshProfile();
  }, [refreshProfile]);

  // Check for active session in household
  const checkActiveSession = useCallback(async (): Promise<Session | null> => {
    if (!authHousehold?.id) return null;

    try {
      const { data, error: sessionError } = await supabase
        .from('sessions')
        .select('*')
        .eq('household_id', authHousehold.id)
        .eq('status', 'active')
        .maybeSingle();

      if (sessionError) {
        console.error('Error checking active session:', sessionError);
        return null;
      }

      if (data) {
        setActiveSession(data as Session);
        
        // Check if partner started the session
        if (data.started_by !== user?.id) {
          setIsPartnerInSession(true);
        }
        
        return data as Session;
      }

      setActiveSession(null);
      setIsPartnerInSession(false);
      return null;
    } catch (err) {
      console.error('checkActiveSession error:', err);
      return null;
    }
  }, [authHousehold?.id, user?.id]);

  // Fetch match history
  const fetchMatchHistory = useCallback(async () => {
    if (!authHousehold?.id) return;

    try {
      // Get completed sessions with matches for this household
      const { data: sessions, error: sessionsError } = await supabase
        .from('sessions')
        .select(`
          id,
          match_meal_id,
          completed_at,
          meals!sessions_match_meal_id_fkey (
            id,
            name,
            photo_url,
            cuisine,
            dietary_tags,
            prep_type
          )
        `)
        .eq('household_id', authHousehold.id)
        .eq('status', 'completed')
        .not('match_meal_id', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(10);

      if (sessionsError) {
        console.error('Error fetching match history:', sessionsError);
        return;
      }

      if (sessions) {
        const history: MatchHistory[] = sessions
          .filter((s: any) => s.meals)
          .map((s: any) => ({
            id: s.id,
            meal: s.meals as Meal,
            matchedAt: s.completed_at,
            sessionId: s.id,
          }));
        
        setMatchHistory(history);
      }
    } catch (err) {
      console.error('fetchMatchHistory error:', err);
    }
  }, [authHousehold?.id]);

  // Set up realtime subscription for session changes
  const setupSessionSubscription = useCallback(() => {
    if (!authHousehold?.id) return;

    cleanupSubscriptions();

    const channel = supabase
      .channel(`household-sessions-${authHousehold.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions',
          filter: `household_id=eq.${authHousehold.id}`,
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const session = payload.new as Session;
            setActiveSession(session);
            
            if (session.started_by !== user?.id) {
              setIsPartnerInSession(true);
            }
          } else if (payload.eventType === 'UPDATE') {
            const session = payload.new as Session;
            
            if (session.status === 'completed') {
              setActiveSession(null);
              setIsPartnerInSession(false);
              
              // Refresh match history if there was a match
              if (session.match_meal_id) {
                await fetchMatchHistory();
              }
            } else {
              setActiveSession(session);
            }
          }
        }
      )
      .subscribe();

    sessionChannelRef.current = channel;
  }, [authHousehold?.id, user?.id, cleanupSubscriptions, fetchMatchHistory]);

  // Initial load and subscription setup
  useEffect(() => {
    if (authHousehold?.id) {
      checkActiveSession();
      fetchMatchHistory();
      setupSessionSubscription();
    } else {
      setActiveSession(null);
      setIsPartnerInSession(false);
      setMatchHistory([]);
    }

    return () => {
      cleanupSubscriptions();
    };
  }, [authHousehold?.id, checkActiveSession, fetchMatchHistory, setupSessionSubscription, cleanupSubscriptions]);

  return {
    household: authHousehold,
    members: authMembers,
    partner,
    loading,
    error,
    activeSession,
    isPartnerInSession,
    matchHistory,
    refreshHousehold,
    fetchMatchHistory,
    checkActiveSession,
  };
}

export default useHousehold;
