/* What an email link brought in the address bar (confirmation, password reset, or an error such
   as an expired link). Read when the app starts, before the
   Supabase client exists, because the client erases it. */
const hash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '');
const params = new URLSearchParams(hash);
export const authLink = { type: params.get('type') || '', error: params.get('error_code') || params.get('error') || '' };

