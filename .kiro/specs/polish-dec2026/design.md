# Polish round — design (Dec 2, 2026)

## R1 — Demo button

- In the `.btnrow` div add `<button class="ghost" id="demo">▶ Demo</button>`
  (first in the row, before Stop / Reset).
- `DEMO_COMMANDS = ['Stack the red cube on the green cube',
  'Pick up the blue cylinder and place it on the shelf',
  'Grab the yellow sphere', 'Place it on the table', 'Reset']`.
- Click handler: if `running` or `commandQueue.length > 0`, ignore.
  Otherwise enqueue all five via `runCommand` (which already parses,
  reports errors to the status line, and queues). Disable the button while
  `running || commandQueue.length > 0`; re-enable in the animation loop
  when a run finishes and the queue is empty (the `running = false;
  setStatus('Ready'); tryNext();` branch in `tick`).
- No new motion code: the existing queue already runs commands strictly
  in order.

## R2 — Stack command

### Parser (extend `parseCommand`, new rules checked BEFORE the existing
### single-word-target rule (2), because "green cube" is two words)

1. `stack the <color> <shape> on the <color> <shape>` →
   `{action:'pickplace', object, target:{kind:'object', ref:targetObj}}`.
   Accept verbs `stack | place | put | move` in this two-word-target form.
2. `place | put it on the <color> <shape>` → `{action:'place',
   object: state.held || state.lastMentioned, target:{kind:'object', ...}}`.
   If no object is held/mentioned → existing "Nothing is held" error.
3. Unknown colour/shape/target → existing `parseError` wording, naming
   what was not understood.

### Targets

- Generalise `buildPlaceSteps(o, targetName)` to accept a target object:
  `{kind:'shelf'|'table'|'object', x, z, restY, label, ref?}`.
  - shelf: as today (`SHELF.restY = 0.56` centre).
  - table: as today (object's own home, `TABLE_REST_Y = 0.11` centre).
  - object: `x = ref.x`, `z = ref.z`,
    `restY = refTopY(ref) + 0.11`, where `refTopY(ref) = ref.restCenterY + 0.11`.
- Add per-object resting state on each entry of `OBJECTS`:
  `o.restCenterY` (0.11 on table, 0.56 on shelf, updated on every release)
  and `o.support` (`'table' | 'shelf' | <object id> | null` while held).
  Initialise from the home positions (all on the table).
- `releaseObjectTo(target)`: new `kind==='object'` branch — snap to
  `(target.x, target.restY, target.z)`, set `o.restCenterY = target.restY`,
  `o.support = target.ref.id`, `o.x / o.z` updated. Existing shelf/table
  branches also set `restCenterY` / `support` consistently.
- `releaseInPlace()` (reset while holding): keep current world position as
  the new rest position; set `restCenterY` from the mesh position.
- `buildPickSteps` unchanged, except the grasp approach uses `o.x / o.z`
  (already the case) — stacked objects are picked from wherever they rest.
- Moving an object that has something stacked on it: the upper object is
  left floating where it was. Deliberate simplification; note it in the
  README under the stack documentation (one line).
- `placeTipY` for object targets = `target.restY + FINGER_REACH` (0.19),
  same formula as today. IK feasibility is checked by the existing
  `ikFeasible` calls; unreachable → existing Unreachable path.
- `parseCommand` 'place it' rule (3) today matches a single-word target;
  extend it with the two-word object-target alternative, keeping the
  single-word behaviour identical.

### Self-test additions (extend `runSelfTest` parser cases)

- `'stack the red cube on the green cube'` → pickplace, object red-cube,
  target object green-cube.
- `'place the blue cylinder on the red cube'` → pickplace, object
  blue-cylinder, target object red-cube.
- `'place it on the green cube'` (with red cube held) → place, object
  red-cube, target object green-cube.
- `'stack the red cube on the purple banana'` → error.
- Update the "20 checks" wording wherever it appears to the true new
  count.

### Chips / docs

- CHIPS: replace `'Move the green cube to the table'` with
  `'Stack the red cube on the green cube'` (keep the other three).
- README + `devpost-draft.md`: document stack forms, the Demo button,
  and the floating-upper-object simplification in one line each.

## R3–R5

- As in requirements.md. Push only after R4 passes. Never touch the
  YouTube video or the Devpost submission.
