import { Redirect } from 'expo-router';
import { useAuth } from '../lib/auth';

export default function Index() {
  const { session, loading, profile, household } = useAuth();
  
  // While loading, don't redirect (splash screen is visible)
  if (loading) {
    return null;
  }
  
  // Redirect based on auth state
  if (session) {
    // If user has no profile or no household, send to onboarding
    if (!profile?.household_id && !household) {
      return <Redirect href="/(auth)/onboarding" />;
    }
    return <Redirect href="/(main)/home" />;
  }
  
  return <Redirect href="/(auth)/welcome" />;
}
