// Supabase project for online play. The publishable key is meant to be public:
// what it can do is limited by the row-level security and the functions in
// supabase/online-play.sql. Never put the service_role (secret) key here.
export const SUPABASE_URL = 'https://afbgxaekugmonwtajjry.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_IGFXJNFik-8XCdNrXXLE8Q_wXVLszOM';

// Loaded only when a player opens online play, so it never slows the first load.
export const SUPABASE_LIBRARY = './vendor/supabase-2.120.1.js';

// Facebook custom-update templates. Create templates with these IDs in the App
// Dashboard (Instant Games > Custom Updates); until they exist, Facebook
// rejects the update and the game simply carries on without the message.
export const FB_TEMPLATE_CHALLENGE = 'challenge';
export const FB_TEMPLATE_YOUR_TURN = 'your_turn';
