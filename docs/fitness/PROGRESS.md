# Fitness prototype progress

## Current branch

Work is on `dev/fitness-prototype`. Do not merge this work into `main` or deploy it without explicit approval.

## Approved visual source

Use the supplied Fitness Coach reference as the visual source of truth: an athletic adult woman with dark brown hair in a high ponytail, a fitted charcoal/black short-sleeve training top, matching black leggings, dark trainers and a black sports watch, standing front-facing against a neutral light-blue-grey studio background. Do not replace her with a generic character.

## Original assets

- `static/fitness/images/fitness-coach.png` — current 1022×1539 coach portrait (`Fitness Coach in Charcoal Activewear.png`), background `#eff2f6`.
- `static/fitness/animations/bodyweight-squat.gif` — current 439×439, eight-frame standing-to-squat-to-standing animation (`Eight-Frame Squat Animation.gif`), 0.2 s per frame (1.6 s loop), background `#eef1f5`.
- `static/fitness/animations/bodyweight-squat-poster.png` — first-frame still extracted from the current GIF for paused or completed player playback.

## Integration

- The fitness hero shows the coach portrait (`fitness-coach.png`), and the player fallback image uses the same coach instead of the removed generic `universal-character.svg`.
- Every exercise card shows the static coach portrait with no generic movement characters or idle motion. Exercises in `exerciseMedia` (currently `BW010`, Bodyweight squat) show a play button over the coach; pressing play swaps in the looping squat GIF inside the card, and pressing pause returns to the coach portrait. Coach portrait boxes (cards and player) use the portrait's own `#eff2f6` background, while the squat clip uses `#eef1f5` so both blend into their box instead of sitting on a visible rectangle.
- Exercise `BW010` plays the real squat animation in the workout player only while playback is running, and the static poster while paused, after completion, or when reduced motion is requested. Other player steps keep the coach portrait instead of rendering a generic stick figure.
- The fitness shell uses border-box sizing and enforces the `hidden` attribute so the player cleanly replaces the builder on desktop; starting a workout scrolls to the top of the player.
- `scripts/validate-fitness.mjs` checks the visual assets, card play control, and absence of generic movement characters.

## Remaining work

- Review the visuals in the `dev/fitness-prototype` Cloudflare Pages preview.
- No changes are made to `main` or Production.
