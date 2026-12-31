# Fitness exercise catalogue: visual movement audit

## Scope and method

The original catalogue contained 104 records but only 13 generic descriptions. Broad movement categories and exercise names are not enough to determine visual equivalence. Each entry has now been reviewed for starting position, contact and support, body and limb placement, path, range, and final position. The chosen execution is in the `motion` fields in `static/fitness/exercises.json`; [the technique specification](EXERCISE_TECHNIQUE_SPEC.md) lists all 104 by name and ID. English and Dutch descriptions on the page use the same chosen executions.

A visual difference in range, support, limb placement, airborne contact or sequence can justify separate demonstrations. A different name, difficulty level, starting frame, or speed alone does not. This is an editorial analysis, not a medical assessment or an automated proof of uniqueness: each animation still needs review for correct and distinguishable technique.

## Removed and replaced

New IDs avoid silently assigning a new exercise to an old ID. All replacements preserve the original level and keep the total at 104.

| Retired | Reason | Replacement | Distinct visible motion |
|---|---|---|---|
| BW044 Prone swimmer | Its old definition repeated BW045's same two-arm sweep, merely starting at the opposite end. | BW105 Prone alternating swimmer | Alternating opposite arm and leg lifts, rather than both arms sweeping together. |
| BW053 Split squat | Its old definition and BW014 both used a fixed split stance and vertical lowering. | BW106 Reverse tabletop hold | Hold the hips raised on both hands and feet, with bent knees. |
| BW025 Supine abdominal brace | The intended internal contraction has no reliably visible motion, so a generic still would not demonstrate it. | BW107 Supine pelvic tilt | Rock the pelvis to bring the lower back toward the floor and return. |

## Related movements retained after defining the difference

| Exercises | Decisive visual distinction |
|---|---|
| BW010 / BW012 | Full comfortable squat versus deliberately shallow squat. |
| BW013 / BW048 | Reverse lunge with a hand on a chair versus without support. |
| BW015 / BW016 / BW054 / BW101 | Repeated two-foot bridge, static two-foot hold, single-leg bridge, and single-leg heel-slide walkout. |
| BW036–BW043, BW074–BW076 | Hand placement, body angle, knees versus toes, lateral shift, forward lean, or assistance distinguish each push-up. BW042 is explicitly knee-supported; BW075 uses a raised assisting hand. |
| BW045 / BW105 | Simultaneous straight-arm sweep versus alternating opposite arm/leg lifts. |
| BW048–BW052 / BW014 | Backward step, forward step, forward travel, lateral step, cross-behind step, and a planted split stance. |
| BW051 / BW059 / BW102 | Step out and return versus fixed wide stance at moderate depth with flat foot versus deep fixed stance with toes lifted on the straight leg. |
| BW065 / BW097 | Controlled alternating knee drives with a foot returned before switching versus both feet briefly airborne during the exchange; not merely a speed change. |
| BW070–BW072 | Wall-supported hold, wall-supported push-up, and unsupported handstand hold. |
| BW077–BW083 | Grounded forward lean, tucked/straddle/full planche, tucked/straight-leg L-sit, and straight-leg V-sit. |
| BW084 / BW085 | Tucked lever versus straight-body dragon flag, both with a stable bench anchor. |
| BW086–BW090 | Target-assisted versus full pistol; supported partial shrimp versus full foot-held shrimp; unheld trailing-leg skater squat. |
| BW095 / BW096 | Push-up and vertical jump versus no push-up and forward broad jump. |
| BW098 / BW061 | A raised top leg and arm create the star shape; the ordinary side plank does not. |
| BW099 / BW064 | BW099 is explicitly a sideways roll between hollow and prone arch; BW064 is a static supine hold. |
| BW103 / BW104 | Vertical wall-supported handstand taps versus feet-elevated pike taps with bent hips. |

The original "hollow-to-arch rock" and "handstand shoulder tap progression" did not specify an executable or unique stage. They are now named **Hollow-to-arch roll** (BW099) and **Feet-elevated pike shoulder tap** (BW104), respectively, to match the defined demonstrations.

## Production and verification

- The page currently exposes 104 exercises; availability does **not** mean that each has an animation. Only BW010 has an animation file connected to the page in this checkout.
- The generated-image ledger in [PROGRESS.md](PROGRESS.md) may refer to outputs outside the repository. Do not regenerate its listed IDs or assume those outputs match the finalized definitions without checking them.
- Before producing or publishing a demonstration, check its ID, stage, equipment, safety, and actual animation frames against the specification. An unreviewed output should not be treated as approved merely because its name matches.
- An exercise may be isometric; its unique visual is then the held position and contact points rather than repeated movement.
- Keep this work on the fitness branch; do not merge or deploy without explicit approval.
