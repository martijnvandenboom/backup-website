# Fitness prototype progress

## Current branch

Work is on `dev/fitness-prototype`. Do not merge this work into `main` or deploy it without explicit approval.

## Approved visual source

Use the supplied Fitness Coach reference as the visual source of truth: an athletic adult woman with dark brown hair in a high ponytail, a fitted charcoal/black short-sleeve training top, matching black leggings, dark trainers and a black sports watch, standing front-facing against a neutral light-grey background. Do not replace her with a generic character.

## Original assets

- `static/fitness/images/fitness-coach.png` — original 1024×1536 coach portrait (`Athletic Woman in Studio Fitness Attire.png`).
- `static/fitness/animations/bodyweight-squat.gif` — original 445×385, nine-frame standing-to-squat-to-standing animation (`Nine-Frame Squat Sequence.gif`), 0.18 s per frame (1.62 s loop).
- `static/fitness/animations/bodyweight-squat-poster.png` — first-frame still extracted from the GIF for paused or completed player playback.

## Integration

- The fitness hero shows the coach portrait (`fitness-coach.png`), and the player fallback image uses the same coach instead of the removed generic `universal-character.svg`.
- Every exercise card shows the static coach portrait with no generic movement characters or idle motion. Exercises in `exerciseMedia` (currently `BW010`, Bodyweight squat) show a play button over the coach; pressing play swaps in the looping squat GIF inside the card, and pressing pause returns to the coach portrait.
- Exercise `BW010` plays the real squat animation in the workout player only while playback is running, and the static poster while paused, after completion, or when reduced motion is requested. Other player steps keep the coach portrait instead of rendering a generic stick figure.
- The fitness shell uses border-box sizing and enforces the `hidden` attribute so the player cleanly replaces the builder on desktop; starting a workout scrolls to the top of the player.
- `scripts/validate-fitness.mjs` checks the visual assets, card play control, and absence of generic movement characters.

## Remaining work

- Review the visuals in the `dev/fitness-prototype` Cloudflare Pages preview.
- No changes are made to `main` or Production.
