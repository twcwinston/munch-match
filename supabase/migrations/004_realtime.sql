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
