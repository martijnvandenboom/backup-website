# Fitness prototype progress

## Current branch

Work is on `dev/fitness-prototype`. Do not merge this work into `main` or deploy it without explicit approval.

## Approved visual source

Use the supplied Fitness Coach reference as the visual source of truth: an athletic adult woman with dark brown hair in a high ponytail, a fitted charcoal/black short-sleeve training top, matching black leggings, dark trainers and a black sports watch, standing front-facing against a neutral light-blue-grey studio background. Do not replace her with a generic character.

## Original assets

- `static/fitness/images/fitness-coach.png` — current 1022×1539 coach portrait (`Fitness Coach in Charcoal Activewear.png`), background `#eff2f6`.
- `static/fitness/animations/bodyweight-squat.gif` — current 439×439, eight-frame standing-to-squat-to-standing animation (`Eight-Frame Squat Animation.gif`), 0.2 s per frame (1.6 s loop), background `#eef1f5`.
- `static/fitness/animations/bodyweight-squat-poster.png` — first-frame still extracted from the current GIF for paused or completed player playback.
- The animation library currently contains 28 wired exercise animations: BW001–BW011 where supplied, BW013–BW015, BW017–BW020, and BW022–BW032 where supplied. Each animation has an ID-named poster for paused/completed playback; BW010 retains its existing `bodyweight-squat-poster.png`.

## Integration

- The fitness hero shows the coach portrait (`fitness-coach.png`), and the player fallback image uses the same coach instead of the removed generic `universal-character.svg`.
- Every exercise card shows the static coach portrait with no generic movement characters or idle motion. The 28 supplied exercises show a play button over the coach; pressing play swaps in that exercise's looping GIF inside the card, and pressing pause returns to the coach portrait.
- All 28 supplied exercises play their real animation in the workout player only while playback is running, and show their ID-named still poster while paused, after completion, or when reduced motion is requested. Exercises without supplied media keep the coach portrait instead of rendering a generic stick figure.
- The fitness shell uses border-box sizing and enforces the `hidden` attribute so the player cleanly replaces the builder on desktop; starting a workout scrolls to the top of the player.
- `scripts/validate-fitness.mjs` checks all 28 animation files, posters, UI wiring, card play controls, and absence of generic movement characters.

## Remaining work

- Review the visuals in the `dev/fitness-prototype` Cloudflare Pages preview.
- The catalogue audit now specifies 103 distinct visual executions; see `EXERCISE_CATALOGUE_AUDIT.md` and `EXERCISE_TECHNIQUE_SPEC.md`. The page uses exercise-specific English and Dutch descriptions. Retired IDs BW044 and BW053 were replaced with BW105 and BW106. BW025's replacement, BW107, was removed because it did not produce a clear visual demonstration.
- Existing generated outputs must still be checked against the final specifications before use; this review did not generate or verify any additional animation files.
- No changes are made to `main` or Production.

## Animation generation ledger

**Generation rule:** Never generate an exercise whose ID appears in the Generated list below. Before every generation, check this ledger and select the next ID marked Not generated. Generate one distinct exercise per image-generation call. Do not reuse a previous exercise's movement prompt.

**Approved generation background:** `#f1f3f6`. Use this exact solid background for every new animation and the regenerated coach portrait. The older asset background values documented above are legacy values and are not the approved new standard.

**Mandatory background compliance — do not skip:** Every generated animation must use a uniform, solid background whose exact hex value is `#f1f3f6`. This is a hard acceptance criterion, not a visual approximation. Every image-generation prompt must explicitly state `solid background exactly #f1f3f6` (not merely “light grey” or “neutral grey”). Before accepting an output, inspect/verify the background color; if the exact color cannot be verified or is visibly different, reject the output and regenerate it. Never mark a non-compliant output complete, never save it as an approved animation, and never move to the next exercise until the current output meets this requirement. Keep the approved Fitness Coach appearance consistent as well.

The current animation containers still use the legacy `#eef1f5`, while portrait containers use `#eff2f6`. When integrating assets on the approved background, match their individual containers without breaking the existing assets. Verify output pixels and visual continuity; an image-generation prompt alone does not guarantee an exact color.

### Generated exercises — do not regenerate

These exercise movements have already been generated in this conversation. GIFs for BW001–BW011 and BW015 are present in this checkout; BW012's GIF is not. Their visual correctness against the final specifications has not yet been verified.

- `BW001` — Wall push-up
- `BW002` — Incline push-up
- `BW003` — Knee push-up
- `BW004` — Scapular push-up
- `BW005` — Prone W raise
- `BW006` — Prone Y raise
- `BW007` — Wall slide
- `BW008` — Arm circles
- `BW009` — Standing chest opener
- `BW010` — Bodyweight squat (pre-existing repository animation)
- `BW011` — Chair-assisted sit-to-stand
- `BW012` — Shallow squat (8-frame GIF generated; binary not yet committed to the repository)
- `BW013` — Supported reverse lunge (test sprite sheet generated in chat; the assembled draft was rejected because the movement appeared physically implausible and the framing and chair shifted. It was not added to the site.)
- `BW015` — Glute bridge

### Not yet generated

All catalogue exercises other than the IDs listed above. BW013 — Supported reverse lunge remains rejected/incomplete and must be resolved separately. To avoid repeating the same failed generation, the next NEW exercise generation is `BW014` — Static split squat. BW013 remains outstanding and must not be marked complete or forgotten.

### Rejected / incomplete generation attempts

- `BW013` — Supported reverse lunge: four conversation image-generation attempts have been made, but none was verified as an exact solid `#f1f3f6` background or saved as a repository GIF. All four are **rejected / incomplete**. Regenerate BW013; do not count any repeated BW013 output as progress until a compliant GIF is saved and verified.
- An additional bodyweight-squat image was generated accidentally after BW010 was already complete. It is a duplicate, not a new exercise, and must not be counted or regenerated.

### File and commit tracking

- Target animation directory: `static/fitness/animations/`
- Record each completed exercise here immediately after its animation file is successfully saved to the branch.
- Do not mark an animation as committed unless the file is confirmed on `dev/fitness-prototype`.
- Keep all work on `dev/fitness-prototype`; never modify `main` or Production without explicit approval.


## Canonical Fitness Coach image — do not substitute

The user has explicitly confirmed that the **one correct main character image** is the existing repository asset below. This exact file is the visual source of truth for the fitness app:

- **Repository:** `martijnvandenboom/backup-website`
- **Branch:** `dev/fitness-prototype`
- **Exact path:** `static/fitness/images/fitness-coach.png`
- **Git blob SHA at confirmation:** `4a989edb7b79c6d42feef820f07a55e8610843d6`
- **Raw image URL:** `https://raw.githubusercontent.com/martijnvandenboom/backup-website/dev/fitness-prototype/static/fitness/images/fitness-coach.png`

**Mandatory instruction for all future work:** When asked to show, inspect, reuse, reference, or generate material based on the app's main fitness character, retrieve and use this exact repository image. Do not generate a replacement, use a generic AI fitness woman, infer the reference from a text description, or show an unrelated image. Preserve the same character identity and appearance in every exercise asset and app screen. If the file cannot be retrieved, say so and ask for access or an upload; never silently substitute another character.

This explicit user confirmation supersedes any generic character description or earlier generated substitute. Keep this note in sync if the canonical asset is deliberately changed by the user.
