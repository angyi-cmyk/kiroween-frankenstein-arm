# Polish round — requirements (Dec 2, 2026)

One focused improvement round on RoboArm NL before the Kiroween submission
lock (Dec 5, 06:00 Beijing). Keep the app's existing architecture, math and
UI. No new dependencies, no build step, still one static `index.html`.

## R1 — One-click demo sequence

- A **Demo** button in the existing button row (next to Stop / Reset).
- Clicking it runs a fixed scripted sequence through the *existing* command
  queue, reusing `runCommand` / `parseCommand` / the sequencer — no parallel
  motion system:
  1. `Stack the red cube on the green cube`
  2. `Pick up the blue cylinder and place it on the shelf`
  3. `Grab the yellow sphere`
  4. `Place it on the table`
  5. `Reset`
- While the demo (or any command) is running, further Demo clicks are
  ignored and the button is disabled; it re-enables when the queue empties.
- Status line narrates each step as today (existing labels).

## R2 — Stack command ("stack X on Y")

- New grammar, all English, same style as the existing parser:
  - `stack the <color> <shape> on the <color> <shape>`
  - `place / put / move the <color> <shape> on the <color> <shape>`
  - `place / put it on the <color> <shape>` (pronoun = held / last-mentioned)
- The target object must exist, must differ from the moved object, and must
  not be held. Unknown target object → the existing helpful parse-error
  message (no guessing).
- Placement: the moved object rests centred on top of the target object:
  rest centre Y = target top Y + moved object half-height (0.11 m).
  Target top Y = its rest centre Y + 0.11 m (true for cube, cylinder and
  sphere here: half-height / half-length / radius are all 0.11 m).
- Track per-object resting state so stacking works on table objects, shelf
  objects, and already-stacked objects: each object records its current rest
  centre Y and what it rests on (`table` / `shelf` / another object id).
  Moving an object that has something stacked on it leaves the upper object
  where it was (documented simplification, not silent magic).
- If the stack target point is unreachable (IK), the existing
  "Unreachable: can't plan that motion" path is used.
- One-click example chips: replace one chip with
  `Stack the red cube on the green cube`.

## R3 — README / repo hygiene

- Fix two stale lines in README.md:
  - "Live once the repo is pushed and GitHub Pages is enabled on the `main`
    branch" → Pages is live since Nov 23, and the branch is `master`, not
    `main`.
  - "Run locally" and links stay correct.
- README Controls table: add the Demo button row.
- README Command syntax: add the stack forms.
- README "What's next": remove the stacking item (done in this round);
  keep Chinese-language commands and the second arm.
- Commit the pending `devpost-draft.md` change (YouTube link filled in
  Nov 23, never committed).
- Update `devpost-draft.md` description: mention the stack command and the
  Demo button; move stacking out of "What's next".

## R4 — Verification (must all pass before any push)

- In-page self-test still 20/20, plus new parser cases for every stack form
  (valid + one bad input), and the self-test line count in the README /
  Devpost draft updated to the real number.
- Headless end-to-end (Playwright, cached Chromium): zero console errors;
  run `Stack the red cube on the green cube` and confirm the red cube ends
  at (-0.75, 0.33, -0.15) m within 5 mm; run the full Demo sequence and
  confirm it finishes with status Ready and no object left held.
- No change to FK/IK constants, joint limits, or the existing 5 objects'
  home positions.

## R5 — Delivery

- Commit + push to `master` on
  `github.com/angyi-cmyk/kiroween-frankenstein-arm` only after R4 passes.
- Report: what changed, verification evidence, and what is left for the
  user (Devpost description paste — the file `devpost-draft.md` is the
  source; the user pastes it, the agent does not log into Devpost).
- Do NOT touch the YouTube video, the Devpost submission itself, or any
  credentials.
