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


## Full catalogue pass — per-entry visual demonstration register

**Review basis:** the current JSON provides broad movement labels and generic descriptions, not detailed execution instructions. Therefore, a safe visual-identity merge cannot be proven from the source data alone. The default is to preserve each entry as a distinct exercise and assign it a distinct demonstration requirement. This avoids incorrectly hiding a meaningful variation.

**Result:** all 104 catalogue entries have been individually accounted for. No entries are deleted, hidden, or merged by this audit. Existing generated IDs remain excluded from future generation by `PROGRESS.md`.

| ID | Exercise | Level | Visual-demo disposition |
|---|---|---|---|
| BW001 | Wall push-up | beginner | Separate demo required pending visual proof of identical execution. |
| BW002 | Incline push-up | beginner | Separate demo required pending visual proof of identical execution. |
| BW003 | Knee push-up | beginner | Separate demo required pending visual proof of identical execution. |
| BW004 | Scapular push-up | beginner | Separate demo required pending visual proof of identical execution. |
| BW005 | Prone W raise | beginner | Separate demo required pending visual proof of identical execution. |
| BW006 | Prone Y raise | beginner | Separate demo required pending visual proof of identical execution. |
| BW007 | Wall slide | beginner | Separate demo required pending visual proof of identical execution. |
| BW008 | Arm circles | beginner | Separate demo required pending visual proof of identical execution. |
| BW009 | Standing chest opener | beginner | Separate demo required pending visual proof of identical execution. |
| BW010 | Bodyweight squat | beginner | Separate demo required pending visual proof of identical execution. |
| BW011 | Chair-assisted sit-to-stand | beginner | Separate demo required pending visual proof of identical execution. |
| BW012 | Shallow squat | beginner | Separate demo required pending visual proof of identical execution. |
| BW013 | Supported reverse lunge | beginner | Separate demo required pending visual proof of identical execution. |
| BW014 | Static split squat | beginner | Separate demo required pending visual proof of identical execution. |
| BW015 | Glute bridge | beginner | Separate demo required pending visual proof of identical execution. |
| BW016 | Glute bridge hold | beginner | Separate demo required pending visual proof of identical execution. |
| BW017 | Standing calf raise | beginner | Separate demo required pending visual proof of identical execution. |
| BW018 | Seated calf raise | beginner | Separate demo required pending visual proof of identical execution. |
| BW019 | Standing hip abduction | beginner | Separate demo required pending visual proof of identical execution. |
| BW020 | Standing hip extension | beginner | Separate demo required pending visual proof of identical execution. |
| BW021 | Dead bug heel tap | beginner | Separate demo required pending visual proof of identical execution. |
| BW022 | Bird dog | beginner | Separate demo required pending visual proof of identical execution. |
| BW023 | Knee plank | beginner | Separate demo required pending visual proof of identical execution. |
| BW024 | Wall plank | beginner | Separate demo required pending visual proof of identical execution. |
| BW025 | Supine abdominal brace | beginner | Separate demo required pending visual proof of identical execution. |
| BW026 | Bent-knee fallout | beginner | Separate demo required pending visual proof of identical execution. |
| BW027 | Heel slides | beginner | Separate demo required pending visual proof of identical execution. |
| BW028 | Cat-cow | beginner | Separate demo required pending visual proof of identical execution. |
| BW029 | Child's pose | beginner | Separate demo required pending visual proof of identical execution. |
| BW030 | Supine knee-to-chest | beginner | Separate demo required pending visual proof of identical execution. |
| BW031 | Standing march | beginner | Separate demo required pending visual proof of identical execution. |
| BW032 | Step-touch | beginner | Separate demo required pending visual proof of identical execution. |
| BW033 | Low-impact jumping jack | beginner | Separate demo required pending visual proof of identical execution. |
| BW034 | Heel digs | beginner | Separate demo required pending visual proof of identical execution. |
| BW035 | Standing side bend | beginner | Separate demo required pending visual proof of identical execution. |
| BW036 | Standard push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW037 | Wide-grip push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW038 | Close-grip push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW039 | Diamond push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW040 | Decline push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW041 | Pike push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW042 | Archer push-up progression | advanced | Separate demo required pending visual proof of identical execution. |
| BW043 | Pseudo-planche push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW044 | Prone swimmer | advanced | Separate demo required pending visual proof of identical execution. |
| BW045 | Prone reverse snow angel | advanced | Separate demo required pending visual proof of identical execution. |
| BW046 | Prone T raise | advanced | Separate demo required pending visual proof of identical execution. |
| BW047 | Hindu push-up | advanced | Separate demo required pending visual proof of identical execution. |
| BW048 | Reverse lunge | advanced | Separate demo required pending visual proof of identical execution. |
| BW049 | Forward lunge | advanced | Separate demo required pending visual proof of identical execution. |
| BW050 | Walking lunge | advanced | Separate demo required pending visual proof of identical execution. |
| BW051 | Lateral lunge | advanced | Separate demo required pending visual proof of identical execution. |
| BW052 | Curtsy lunge | advanced | Separate demo required pending visual proof of identical execution. |
| BW053 | Split squat | advanced | Separate demo required pending visual proof of identical execution. |
| BW054 | Single-leg glute bridge | advanced | Separate demo required pending visual proof of identical execution. |
| BW055 | Single-leg calf raise | advanced | Separate demo required pending visual proof of identical execution. |
| BW056 | Single-leg Romanian hinge | advanced | Separate demo required pending visual proof of identical execution. |
| BW057 | Wall sit | advanced | Separate demo required pending visual proof of identical execution. |
| BW058 | Squat pulse | advanced | Separate demo required pending visual proof of identical execution. |
| BW059 | Cossack squat | advanced | Separate demo required pending visual proof of identical execution. |
| BW060 | Forearm plank | advanced | Separate demo required pending visual proof of identical execution. |
| BW061 | Side plank | advanced | Separate demo required pending visual proof of identical execution. |
| BW062 | Reverse crunch | advanced | Separate demo required pending visual proof of identical execution. |
| BW063 | Bicycle crunch | advanced | Separate demo required pending visual proof of identical execution. |
| BW064 | Hollow body hold | advanced | Separate demo required pending visual proof of identical execution. |
| BW065 | Mountain climber | advanced | Separate demo required pending visual proof of identical execution. |
| BW066 | Burpee step-back | advanced | Separate demo required pending visual proof of identical execution. |
| BW067 | Jumping jack | advanced | Separate demo required pending visual proof of identical execution. |
| BW068 | High knees | advanced | Separate demo required pending visual proof of identical execution. |
| BW069 | Skater step | advanced | Separate demo required pending visual proof of identical execution. |
| BW070 | Wall-supported handstand hold | professional | Separate demo required pending visual proof of identical execution. |
| BW071 | Wall-supported handstand push-up | professional | Separate demo required pending visual proof of identical execution. |
| BW072 | Freestanding handstand hold | professional | Separate demo required pending visual proof of identical execution. |
| BW073 | Clap push-up | professional | Separate demo required pending visual proof of identical execution. |
| BW074 | Archer push-up | professional | Separate demo required pending visual proof of identical execution. |
| BW075 | One-arm push-up progression | professional | Separate demo required pending visual proof of identical execution. |
| BW076 | One-arm push-up | professional | Separate demo required pending visual proof of identical execution. |
| BW077 | Planche lean | professional | Separate demo required pending visual proof of identical execution. |
| BW078 | Tuck planche progression | professional | Separate demo required pending visual proof of identical execution. |
| BW079 | Straddle planche progression | professional | Separate demo required pending visual proof of identical execution. |
| BW080 | Full planche progression | professional | Separate demo required pending visual proof of identical execution. |
| BW081 | L-sit floor progression | professional | Separate demo required pending visual proof of identical execution. |
| BW082 | L-sit hold | professional | Separate demo required pending visual proof of identical execution. |
| BW083 | V-sit progression | professional | Separate demo required pending visual proof of identical execution. |
| BW084 | Dragon flag progression | professional | Separate demo required pending visual proof of identical execution. |
| BW085 | Dragon flag | professional | Separate demo required pending visual proof of identical execution. |
| BW086 | Pistol squat to target | professional | Separate demo required pending visual proof of identical execution. |
| BW087 | Full pistol squat | professional | Separate demo required pending visual proof of identical execution. |
| BW088 | Shrimp squat progression | professional | Separate demo required pending visual proof of identical execution. |
| BW089 | Full shrimp squat | professional | Separate demo required pending visual proof of identical execution. |
| BW090 | Skater squat | professional | Separate demo required pending visual proof of identical execution. |
| BW091 | Jump lunge | professional | Separate demo required pending visual proof of identical execution. |
| BW092 | Tuck jump | professional | Separate demo required pending visual proof of identical execution. |
| BW093 | Broad jump | professional | Separate demo required pending visual proof of identical execution. |
| BW094 | Single-leg squat jump | professional | Separate demo required pending visual proof of identical execution. |
| BW095 | Burpee with push-up and jump | professional | Separate demo required pending visual proof of identical execution. |
| BW096 | Burpee broad jump | professional | Separate demo required pending visual proof of identical execution. |
| BW097 | Explosive mountain climber | professional | Separate demo required pending visual proof of identical execution. |
| BW098 | Side plank with star | professional | Separate demo required pending visual proof of identical execution. |
| BW099 | Hollow-to-arch rock | professional | Separate demo required pending visual proof of identical execution. |
| BW100 | Reverse plank leg lift | professional | Separate demo required pending visual proof of identical execution. |
| BW101 | Single-leg bridge walkout | professional | Separate demo required pending visual proof of identical execution. |
| BW102 | Deep-range Cossack squat | professional | Separate demo required pending visual proof of identical execution. |
| BW103 | Wall handstand shoulder tap | professional | Separate demo required pending visual proof of identical execution. |
| BW104 | Handstand shoulder tap progression | professional | Separate demo required pending visual proof of identical execution. |

### Pair checks requiring explicit visual equivalence evidence

These names are related, but the current catalogue descriptions do not establish that the actual execution is identical. They therefore remain separate demonstration requirements for now:

- **BW010 / BW012 — bodyweight squat / shallow squat:** different depth is a visible range-of-motion difference.
- **BW013 / BW048 — supported reverse lunge / reverse lunge:** support changes the demonstrated setup and balance strategy.
- **BW014 / BW053 — static split squat / split squat:** potentially identical, but the catalogue does not specify stance, depth, or whether the latter includes stepping. Keep separate until definitions are clarified.
- **BW042 / BW074 — archer push-up progression / archer push-up:** progression may include assisted or partial range; keep separate until the progression stage is specified.
- **BW075 / BW076 — one-arm push-up progression / one-arm push-up:** progression and full version may have visibly different support and range.
- **BW084 / BW085 — dragon flag progression / dragon flag:** partial versus full lever changes body position and range.
- **BW086 / BW087 — pistol squat to target / full pistol squat:** target and depth visibly distinguish the execution.
- **BW088 / BW089 — shrimp squat progression / full shrimp squat:** progression stage and range may differ visibly.
- **BW059 / BW102 — Cossack squat / deep-range Cossack squat:** depth is a visible range-of-motion distinction.
- **BW065 / BW097 — mountain climber / explosive mountain climber:** if only tempo differs, one loop could be reused; if the explosive version uses a distinct airborne/rapid leg-switch action, it needs its own demo. Keep separate pending explicit technique.
- **BW103 / BW104 — wall handstand shoulder tap / handstand shoulder tap progression:** wall support is a visible setup difference; keep separate.

### Data-quality issue blocking stronger deduplication

The current descriptions are templated by broad movement family (for example, all push entries say essentially the same thing). They do not specify start position, support points, joint path, range, tempo, or end position. A name-only audit cannot responsibly conclude that two exercises are visually identical. The next catalogue-quality improvement should add structured execution fields (setup, movement sequence, range/target, support, and key visual distinction) before any exercise is hidden or shares an animation.

### Generation planning

- Preserve the existing generated ledger: BW001–BW012 and BW015 must not be regenerated.
- Do not generate any new animation until the exercise's visual execution is sufficiently specified.
- For remaining entries, generate one distinct demo per ID unless a future, explicit technique-level review proves two executions are visually identical.
- The unique-demo planning ceiling is currently 104 entries, not a claim that all 104 are guaranteed to require different files. The final count can only decrease after reliable technique definitions demonstrate visual identity.
