# HANDOFF — read this first (for any AI assistant or human picking up this project)

## Who the owner is
Gio. Does NOT know how to code. Wants simple, step-by-step instructions and, when code changes,
the COMPLETE updated file (not snippets), so it can be pasted over the old one. Keep answers short.

## What this project is
A vertical (9:16) animated scene for Instagram Reels, drawn entirely out of text/code characters
on a black background (like a screen-recorded "code" effect). Plain HTML + JavaScript canvas.
No libraries, nothing to install.

Files:
- `index.html` — the page (just a 1080x1920 canvas). Rarely needs changes.
- `main.js` — the whole animation. All tweakable numbers are in the "knobs" block near the top.

## What the scene does (loops every 24 seconds)
1. 0–4s: a small man builds himself out of flickering code characters, feet first. A chair builds too.
2. 4.4–10.7s: the man walks toward a floating, spinning chair. Every footstep sends a water-like
   ripple (made of characters) through the ground.
3. 10.7s: he touches the chair; it explodes into code, a big shockwave ripples the ground, and he is
   pushed away slowly as he dissolves into code.
4. The whole scene rotates slowly the entire time. A red timer (`t 04.37s`) sits top-right.
5. The chair is drawn with NO depth cues (flat projection, same size/brightness) on purpose, so the
   viewer's brain can flip which way it seems to spin (spinning-dancer illusion).

Controls: SPACE reverses the chair spin (before the explosion), R restarts.
URL option: `index.html?t=8` freezes the scene at 8 seconds (useful for checking a moment).

## How to run it
- VS Code: install the "Live Server" extension, right-click `index.html` -> "Open with Live Server".
- Or just double-click `index.html` to open it in Chrome.
- To make a video for Instagram: screen-record the browser window sized 9:16, or ask for an MP4 render.

## Easy things to tweak (all in `main.js`)
- `SCALE` — bigger number = bigger scene (the man is currently small on screen).
- `SCENE_SPIN` — how fast the whole scene turns. `CHAIR_SPIN` — chair spin speed.
- `T.walk`, `T.touch`, `T.loop` — timing (when walking starts, when he touches the chair, loop length).
- Ripple strength: the `amp:` numbers in the ripples section (steps 0.17, shockwave 0.45).
- `PITCH` — camera tilt. `FONT` — character size.

## Known issues / next ideas
- After the explosion the man becomes a dense cloud; ideally he stays man-shaped a bit longer while drifting.
- Step ripples are subtle compared to the shockwave.
- The man looks small on the 9:16 screen.
- No sound. No built-in video export yet (only screen recording).

## Style rules for whoever continues
- Keep it dependency-free (plain canvas) unless the owner asks otherwise.
- After any change, check the animation at several moments (`?t=2`, `?t=8`, `?t=11.5`, `?t=16`).
- Tell the owner exactly which file(s) changed and what to do next, in short plain steps.
