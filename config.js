// Online accounts. Leave these empty and the game runs in guest mode (progress saved in the browser only).
// supabaseUrl and supabaseKey: Supabase dashboard > Project Settings > API ("Project URL" and the anon / publishable key).
// turnstileSiteKey: Cloudflare dashboard > Turnstile > your widget's site key (the secret key goes into Supabase, never here).
// All three are meant to be public; the rules in supabase/schema.sql are what protect accounts.
window.POWDER_CFG = {
  supabaseUrl: '',
  supabaseKey: '',
  turnstileSiteKey: ''
};
