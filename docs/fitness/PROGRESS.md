# Fitness prototype progress

## Current branch

Work is on `dev/fitness-prototype`. Do not merge this work into `main` or deploy it without explicit approval.

## Verified GitHub state

The branch currently contains commit `45940e29ae703d4a6b6501cbfcfe40c807a65eb2` (`Add Fitness Coach squat animation`).

The existing `static/fitness/animations/bodyweight-squat.gif` was previously inspected and found to be a tiny 48×41 px animation, not the original usable animation.

## Approved visual source

Use the supplied Fitness Coach reference as the visual source of truth: an athletic adult woman with dark brown hair in a high ponytail, a fitted charcoal/black short-sleeve training top, matching black leggings, dark trainers and a black sports watch, standing front-facing against a neutral light-grey background. Do not replace her with a generic character.

## Original assets recovered

The original source assets are available in the working session that recovered them:

- `Athletic Woman in Studio Fitness Attire.png` — 1,792,779 bytes.
- `Nine-Frame Squat Sequence.gif` — 336,346 bytes; nine-frame standing-to-squat-to-standing sequence.

Intended repository destinations:

- `static/fitness/images/fitness-coach.png`
- `static/fitness/animations/bodyweight-squat.gif`

## Remaining work

1. Copy the original PNG and GIF into the intended repository paths, replacing the tiny placeholder GIF with the full original animation.
2. Check image dimensions, GIF frame count, animation timing and file rendering in the fitness UI.
3. Confirm the app references these paths and that the coach character remains visually consistent.
4. Run the relevant project checks/build.
5. Commit and push only to `dev/fitness-prototype`.

## Important status

This document records the recovered assets and intended integration. The original binary PNG and GIF are **not included in this commit**; they still need to be added to the repository. No changes are made to `main` or Production.
