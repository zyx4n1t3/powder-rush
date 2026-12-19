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

## Saved progress

Coins, unlocks, best runs, and settings are stored locally in your browser. Saves do not sync across browsers or devices. Clearing site data removes saved progress.

The original Claude-hosted version includes optional account and admin integrations. These are unavailable on GitHub Pages; the public game uses guest mode. No backend credentials or player data are included in this repository.

## Development and publishing

The game is in `index.html`. There is no build step. Serve this folder with a static HTTP server, or publish the `main` branch's root folder through GitHub Pages.

The game loads Three.js r128 from cdnjs and fonts from Google Fonts, so an internet connection is needed. The Three.js library is distributed under the MIT license; font licensing is provided by Google Fonts.
