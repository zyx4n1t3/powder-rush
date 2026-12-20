# Powder Rush

A browser skiing game with eight mountains, an endless run, tricks, rails, coins, and a gear shop.

## Play

**[Play Powder Rush](https://zyx4n1t3.github.io/powder-rush/)**

Use a current browser with WebGL enabled. No installation or account is required.

## Controls

| Action | Keyboard |
| --- | --- |
| Steer, tuck, brake; flip and spin in the air | WASD or arrow keys |
| Charge and jump | Hold Space, then release |
| Barrel roll | Q / E |
| Grabs | J / K / L / I |
| Toggle slow motion | T |
| Switch camera | C |
| Restart run | R |
| Pause | Escape or P |

Gamepad and touch controls are also included. Open **Controls & tricks** in the game for details. Key bindings can be changed in Settings.

## Saved progress and accounts

Without an account, coins, unlocks and settings are stored in your browser only. They do not sync across devices, and clearing site data removes them.

Players can create a free account (email, password of 6+ characters, one username per account) to keep progress online. Accounts run on [Supabase](https://supabase.com) with a [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) bot check. Until `config.js` is filled in, the game runs in guest mode.

To turn accounts on:

1. Create a Supabase project. In the SQL Editor, run `supabase/schema.sql`.
2. In Authentication > Sign In / Providers > Email, keep email sign-up and **Confirm email** on and set the minimum password length to 6.
3. Create a Turnstile widget for `zyx4n1t3.github.io` in the Cloudflare dashboard. In Supabase, open Authentication > Attack Protection, enable captcha, choose Turnstile and paste the **secret** key.
4. In Authentication > URL Configuration, set the Site URL to `https://zyx4n1t3.github.io/powder-rush/`.
5. Put the project URL, the anon (publishable) key and the Turnstile **site** key into `config.js` and push. These three values are public by design; never put the Supabase service-role key or the Turnstile secret in this repository.
6. Create your own account in the game, then make yourself owner in the SQL Editor (see the last line of `schema.sql`). The owner can make other players admins from the in-game Admin panel.

## Development and publishing

The game is in `index.html`. There is no build step. Serve this folder with a static HTTP server, or publish the `main` branch's root folder through GitHub Pages.

The game loads Three.js r128 from cdnjs and fonts from Google Fonts, so an internet connection is needed. The Three.js library is distributed under the MIT license; font licensing is provided by Google Fonts.
