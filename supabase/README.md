# Munch Match - Supabase Backend

This directory contains the Supabase configuration and database migrations for the Munch Match app.

## Schema Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   profiles  │────▶│  households │◀────│   sessions  │
│             │     │             │     │             │
│ id (PK)     │     │ id (PK)     │     │ id (PK)     │
│ name        │     │ code        │     │ household_id│
│ household_id│     │ created_by  │     │ started_by  │
│ dietary_... │     │ max_members │     │ status      │
│ push_token  │     └─────────────┘     │ match_meal  │
└─────────────┘                         └──────┬──────┘
       │                                       │
       │     ┌─────────────┐                   │
       │     │    meals    │                   │
       │     │             │◀──────────────────┤
       │     │ id (PK)     │                   │
       │     │ name        │     ┌─────────────┐
       │     │ cuisine     │◀────│   swipes    │
       │     │ dietary_tags│     │             │
       │     │ prep_type   │     │ session_id  │
       │     └─────────────┘     │ user_id     │
       │                         │ meal_id     │
       ▼                         │ direction   │
┌─────────────┐                  └─────────────┘
│subscriptions│
│             │
│ user_id     │
│ plan        │
│ status      │
└─────────────┘
```

## Tables

### `profiles`
Extends Supabase `auth.users`. Created automatically when a user signs up.
- `dietary_preferences`: JSONB array of dietary restrictions (e.g., `["vegetarian", "gluten-free"]`)
- `push_token`: For push notifications

### `households`
Two users form a household to swipe together.
- `code`: Unique word-pair code like "PIZZA-SPICY" for invites
- `max_members`: Default 2 (couple mode)

### `meals`
The meal catalog users swipe through.
- `prep_type`: `'homemade'`, `'takeout'`, or `'either'`
- `dietary_tags`: JSONB array for filtering

### `sessions`
A swiping session between household members.
- `status`: `'active'`, `'completed'`, or `'expired'`
- `match_meal_id`: Set when both users swipe right on the same meal

### `swipes`
Individual swipe actions within a session.
- `direction`: `'left'`, `'right'`, `'superlike'`, or `'skip'`

### `subscriptions`
User subscription status for premium features.
- `plan`: `'free'`, `'monthly'`, `'annual'`, or `'lifetime'`

## RPC Functions

### `create_household(user_id UUID)`
Creates a new household with a random code and adds the user to it.

```typescript
const { data, error } = await supabase.rpc('create_household', {
  p_user_id: user.id
});
// Returns: { id, code: "PIZZA-SPICY", ... }
```

### `join_household(user_id UUID, invite_code TEXT)`
Joins an existing household by code.

```typescript
const { data, error } = await supabase.rpc('join_household', {
  p_user_id: user.id,
  p_invite_code: 'PIZZA-SPICY'
});
// Returns the household row
// Throws if code invalid or household full
```

### `create_session(user_id UUID)`
Starts a new swiping session for the user's household.

```typescript
const { data, error } = await supabase.rpc('create_session', {
  p_user_id: user.id
});
// Returns: { id, household_id, status: 'active', ... }
// Throws if household has < 2 members or active session exists
```

## Realtime Subscriptions

Sessions and swipes tables have realtime enabled. Subscribe to changes:

```typescript
// Watch for session updates (match notifications!)
supabase
  .channel('session-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'sessions',
    filter: `household_id=eq.${householdId}`
  }, (payload) => {
    if (payload.new.status === 'completed') {
      // We have a match!
      const matchedMealId = payload.new.match_meal_id;
    }
  })
  .subscribe();

// Watch partner's swipes
supabase
  .channel('swipe-updates')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'swipes',
    filter: `session_id=eq.${sessionId}`
  }, (payload) => {
    // Partner swiped on something
  })
  .subscribe();
```

## Local Development

### Prerequisites
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- Docker Desktop

### Start Local Supabase

```bash
# From the supabase directory
supabase start

# This will output:
# - API URL: http://127.0.0.1:54321
# - Studio URL: http://127.0.0.1:54323
# - anon key: eyJ...
# - service_role key: eyJ...
```

### Run Migrations

Migrations run automatically on `supabase start`. To run manually:

```bash
# Apply all migrations
supabase db reset

# Generate a new migration
supabase migration new my_new_migration
```

### Stop Local Supabase

```bash
supabase stop
```

## Migration Files

| File | Description |
|------|-------------|
| `001_initial_schema.sql` | Core tables and relationships |
| `002_rls_policies.sql` | Row Level Security policies |
| `003_functions.sql` | RPC functions and triggers |
| `004_realtime.sql` | Realtime publication setup |
| `005_indexes.sql` | Performance indexes |

## Security (RLS)

All tables have Row Level Security enabled:

- **profiles**: Read own + household members. Update own only.
- **households**: Members can read. Creator can update.
- **meals**: Everyone can read active meals.
- **sessions**: Household members can read/create.
- **swipes**: Household members can read. Insert own only.
- **subscriptions**: Read own only.

## Environment Variables

For your React Native app:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

For local development:

```env
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-local-anon-key
```
