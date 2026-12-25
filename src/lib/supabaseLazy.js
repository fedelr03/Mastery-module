/* The account library is large and a visitor without a session doesn't need it to see the
   landing page, so it is downloaded apart. Everyone shares the same single client. */
let pending = null;
export const loadSupabase = () =>
  (pending ||= import('../supabase').then((m) => m.supabase).catch((err) => { pending = null; throw err; }));
