# Fitness exercise catalogue audit

**Branch:** `dev/fitness-prototype`  
**Source:** `static/fitness/exercises.json`  
**Catalogue reviewed:** 104 entries (BW001–BW104)  
**Status:** Preliminary movement/variation audit. No exercise entries have been deleted or merged yet.

## Why the current movement field is insufficient

The `movement` field is a broad classification (for example, `Push`, `Squat`, or `Core`), not a unique movement identifier. Exercises sharing that label are not necessarily duplicates. A wall push-up, pike push-up, and one-arm push-up are all classified as Push but have substantially different body positions and should not automatically share an animation.

The audit therefore separates:
- **Same movement / progression:** likely share one animation, with different range, assistance, tempo, or difficulty explained in exercise instructions.
- **Distinct variation:** different movement path or body position; retain a separate animation.
- **Needs review:** current name and metadata are not sufficient to make a safe merge decision.

## Preliminary merge candidates

These are candidates for shared animation or consolidation, not automatic deletion decisions.

| Candidate group | IDs | Recommendation |
|---|---|---|
| Prone W/Y/T raises | BW005, BW006, BW046 | Keep separate: arm shapes and movement paths differ. |
| Bodyweight squat / shallow squat | BW010, BW012 | Share squat animation; shallow range is a coaching variation. |
| Chair-assisted sit-to-stand | BW011 | Keep separate: chair and hand support materially change the movement. |
| Cossack squat / deep-range Cossack squat | BW059, BW102 | Share animation; depth is a range variation. |
| Pistol squat to target / full pistol squat | BW086, BW087 | Candidate for one progression animation showing target-assisted to full range; confirm desired coaching distinction. |
| Shrimp squat progression / full shrimp squat | BW088, BW089 | Candidate for one progression animation; confirm desired coaching distinction. |
| Supported reverse lunge / reverse lunge | BW013, BW048 | Candidate for shared movement animation with optional support; confirm whether support is required in the beginner version. |
| Static split squat / split squat | BW014, BW053 | Likely same movement; consolidate unless the catalogue defines a meaningful stance or range difference. |
| Archer push-up progression / archer push-up | BW042, BW074 | Candidate for one progression animation. |
| One-arm push-up progression / one-arm push-up | BW075, BW076 | Candidate for one progression animation. |
| Dragon flag progression / dragon flag | BW084, BW085 | Candidate for one progression animation. |
| Handstand shoulder tap / progression | BW103, BW104 | Candidate for one progression animation; verify wall support and progression details. |
| Mountain climber / explosive mountain climber | BW065, BW097 | Likely share the same movement animation; tempo can be described separately. |
| Side plank / side plank with star | BW061, BW098 | Keep separate: star adds a distinct limb movement and balance demand. |
| Glute bridge / single-leg glute bridge | BW015, BW054 | Keep separate: bilateral and unilateral mechanics differ. |
| Glute bridge / single-leg bridge walkout | BW015, BW101 | Keep separate: walkout changes the movement path. |
| Hollow body hold / hollow-to-arch rock | BW064, BW099 | Keep separate: static hold versus rocking transition. |
| Burpee step-back / burpee with push-up and jump / burpee broad jump | BW066, BW095, BW096 | Keep separate: materially different sequences and finish positions. |

## Other distinct movements to preserve

The following are not duplicates merely because they share a broad classification:

- **Push:** BW001–BW004, BW036–BW043, BW047, BW071, BW073–BW076. Wall, incline, knee, standard, grip variants, pike, decline, Hindu, handstand, explosive, archer, and unilateral forms differ in body position or movement path.
- **Lunge:** BW049–BW052 and BW091. Forward, walking, lateral, curtsy, and jump lunges have different trajectories.
- **Hip:** BW019, BW020, BW054, BW101. Abduction, extension, unilateral bridge, and bridge walkout are different actions.
- **Core:** BW021–BW027, BW060–BW064, BW081–BW085, BW098–BW100. These include different positions, limb actions, and static versus dynamic work.
- **Mobility:** BW007–BW009, BW028–BW030, BW035. Shoulder, chest, spinal, and hip mobility drills are distinct.
- **Cardio:** BW031–BW034, BW067–BW069, BW095–BW097. Similar cardio labels do not imply identical choreography.
- **Skill:** BW070, BW072, BW077–BW083, BW103–BW104. Different balance and body-shape skills need separate review.

## Required next decisions

1. Confirm which preliminary candidate groups should share one animation.
2. Decide whether exercise variations remain separate catalogue entries linked to a shared animation, or whether redundant entries should be removed.
3. Add an explicit `animation_id` (or equivalent) to each exercise so multiple exercise records can intentionally reuse one animation.
4. Only after approval, update `exercises.json`, validate all references, and recalculate the unique animation count.

## Safety and change control

- Do not delete exercise records solely because their broad `movement` values match.
- Preserve useful level/progression information and coaching distinctions.
- No production/main changes.
- No further animation generation until the consolidation mapping is approved.

## Approved product rule — unique visual demonstrations only

**User-approved decision:** Only make exercises available in the app when they have a unique visual demonstration. Do not merge visually different variations merely because they share a broad movement label or exercise family.

Consequences:
- If two exercises require visibly different body positions, range of motion, limb paths, support, or movement sequence, they remain separate exercises and need separate demonstrations.
- If two catalogue entries would show the same execution and differ only in non-visual metadata, they may share one demonstration; assess this case individually.
- A progression that visibly changes the movement must have its own demonstration (or a clear sequence that accurately demonstrates the progression).
- Do not delete, merge, or hide entries based only on the preliminary candidate list above.
- Before any future generation, verify the exercise's visual execution and confirm its ID is not already in `PROGRESS.md`.
- Do not generate more animations until the catalogue has been reviewed against this rule and the final set of unique demonstrations is established.

The goal is not to minimize the animation count. The goal is to ensure every available exercise is accurately and distinctly demonstrated.
