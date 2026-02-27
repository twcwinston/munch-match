import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase } from './supabase';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile, Household, HouseholdMember } from './types';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  household: Household | null;
  householdMembers: HouseholdMember[];
  loading: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  createHousehold: () => Promise<Household>;
  joinHousehold: (code: string) => Promise<Household>;
  leaveHousehold: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [householdMembers, setHouseholdMembers] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch user profile
  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    return data as Profile;
  }, []);

  // Fetch household and members
  const fetchHousehold = useCallback(async (householdId: string) => {
    const { data: householdData, error: householdError } = await supabase
      .from('households')
      .select('*')
      .eq('id', householdId)
      .single();

    if (householdError) {
      console.error('Error fetching household:', householdError);
      return { household: null, members: [] };
    }

    const { data: membersData, error: membersError } = await supabase
      .from('profiles')
      .select('id, name, dietary_preferences')
      .eq('household_id', householdId);

    if (membersError) {
      console.error('Error fetching household members:', membersError);
      return { household: householdData as Household, members: [] };
    }

    return {
      household: householdData as Household,
      members: membersData as HouseholdMember[],
    };
  }, []);

  // Refresh profile data
  const refreshProfile = useCallback(async () => {
    if (!user?.id) return;

    const profileData = await fetchProfile(user.id);
    if (profileData) {
      setProfile(profileData);

      if (profileData.household_id) {
        const { household: h, members } = await fetchHousehold(profileData.household_id);
        setHousehold(h);
        setHouseholdMembers(members);
      } else {
        setHousehold(null);
        setHouseholdMembers([]);
      }
    }
  }, [user?.id, fetchProfile, fetchHousehold]);

  // Initialize session and profile
  useEffect(() => {
    const initSession = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          const profileData = await fetchProfile(currentSession.user.id);
          if (profileData) {
            setProfile(profileData);

            if (profileData.household_id) {
              const { household: h, members } = await fetchHousehold(profileData.household_id);
              setHousehold(h);
              setHouseholdMembers(members);
            }
          }
        }
      } catch (error) {
        console.error('Error initializing session:', error);
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        const profileData = await fetchProfile(session.user.id);
        if (profileData) {
          setProfile(profileData);

          if (profileData.household_id) {
            const { household: h, members } = await fetchHousehold(profileData.household_id);
            setHousehold(h);
            setHouseholdMembers(members);
          }
        }
      } else {
        setProfile(null);
        setHousehold(null);
        setHouseholdMembers([]);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile, fetchHousehold]);

  const signUp = async (email: string, password: string, displayName: string) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Signup failed - no user returned');

    // Create profile with display name
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        name: displayName,
        dietary_preferences: [],
      });

    if (profileError) {
      console.error('Error creating profile:', profileError);
      // Don't throw - profile trigger might have created it
    }

    // Fetch the created profile
    const profileData = await fetchProfile(authData.user.id);
    if (profileData) {
      setProfile(profileData);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
    setHousehold(null);
    setHouseholdMembers([]);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user?.id) throw new Error('No user logged in');

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (error) throw error;

    // Refresh profile
    await refreshProfile();
  };

  const createHousehold = async (): Promise<Household> => {
    if (!user?.id) throw new Error('No user logged in');

    const { data, error } = await supabase
      .rpc('create_household', { p_user_id: user.id });

    if (error) throw error;

    const newHousehold = data as Household;
    
    // Refresh to get updated state
    await refreshProfile();

    return newHousehold;
  };

  const joinHousehold = async (code: string): Promise<Household> => {
    if (!user?.id) throw new Error('No user logged in');

    const { data, error } = await supabase
      .rpc('join_household', { 
        p_user_id: user.id, 
        p_invite_code: code.toUpperCase().trim() 
      });

    if (error) throw error;

    const joinedHousehold = data as Household;
    
    // Refresh to get updated state
    await refreshProfile();

    return joinedHousehold;
  };

  const leaveHousehold = async () => {
    if (!user?.id) throw new Error('No user logged in');

    const { error } = await supabase
      .from('profiles')
      .update({ household_id: null })
      .eq('id', user.id);

    if (error) throw error;

    setHousehold(null);
    setHouseholdMembers([]);
    await refreshProfile();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        household,
        householdMembers,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
        createHousehold,
        joinHousehold,
        leaveHousehold,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
