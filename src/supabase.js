import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ldywxoxanulmnjtcmucg.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkeXd4b3hhbnVsbW5qdGNtdWNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzODY3MDUsImV4cCI6MjA4OTk2MjcwNX0.A9L18tI9xEAy66n7kfMu6wSNjWvVNjaq1wcc7j-EVi4';

/* What an email link brought in the address bar (confirmation, password reset, or an error such
   as an expired link). Read here, before createClient, because the client erases it. */
const hash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '');
const params = new URLSearchParams(hash);
export const authLink = { type: params.get('type') || '', error: params.get('error_code') || params.get('error') || '' };

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
