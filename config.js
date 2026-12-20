// Online accounts. Leave these empty and the game runs in guest mode (progress saved in the browser only).
// supabaseUrl and supabaseKey: Supabase dashboard > Project Settings > API ("Project URL" and the anon / publishable key).
// turnstileSiteKey: Cloudflare dashboard > Turnstile > your widget's site key (the secret key goes into Supabase, never here).
// All three are meant to be public; the rules in supabase/schema.sql are what protect accounts.
window.POWDER_CFG = {
  supabaseUrl: 'https://vysbbhkryreawyucdibl.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5c2JiaGtyeXJlYXd5dWNkaWJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NjcxMTYsImV4cCI6MjExMzM0MzExNn0.P3aQ9Z-KheMgcZcUNAX7-9U22VVU-M2ag9FLjfLAkUk',
  turnstileSiteKey: ''
};
