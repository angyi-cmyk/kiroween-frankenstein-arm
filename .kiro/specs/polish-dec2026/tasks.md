# Polish round — tasks (Dec 2, 2026)

Work in `~/workspace/kiroween` only. Implement in order; verify each task
before moving on. Do not push until Task 7 passes.

- [x] 1. Read `index.html`, `README.md`, `devpost-draft.md` and this spec
      (requirements.md + design.md). Confirm the current self-test count
      and the exact parser-rule order before editing.
- [x] 2. Parser: implement the stack rules in `parseCommand` (design.md
      R2), including the two-word object target, the pronoun form, and
      error messages. Keep every existing rule and its behaviour.
- [x] 3. Placement: generalise `buildPlaceSteps` to object targets, add
      `restCenterY` / `support` tracking, and update `releaseObjectTo` /
      `releaseInPlace` per design.md R2.
- [x] 4. Demo button: add the `▶ Demo` button and its handler per
      design.md R1 (fixed 5-command sequence, disable-while-running).
- [x] 5. Chips + docs: update CHIPS, README (live-demo line, branch
      master, Controls, Command syntax, What's next), and
      `devpost-draft.md` (stack + Demo in the description, stacking out
      of "What's next"). Commit the pending `devpost-draft.md` video-link
      change together with these edits.
- [x] 6. Self-test: add the four parser cases from design.md R2 and
      update the check-count wording everywhere to the true number.
- [x] 7. Verify headless (Playwright with the cached Chromium in
      `~/.cache/ms-playwright`; `npx playwright` 1.65.2 is available,
      the python module is not):
      - serve the repo over local HTTP, load the page, assert zero
        console errors and the self-test line reports ALL PASSED;
      - run `Stack the red cube on the green cube` via `window.RoboArm`
        and assert the red cube ends at (-0.75, 0.33, -0.15) m ±5 mm;
      - run the full Demo sequence via the Demo button and assert it
        finishes with status Ready, nothing held, no console errors;
      - re-run the original end-to-end command (pick red cube to shelf)
        and assert the cube lands at (0.90, 0.56, 0.30) m.
      - Fix failures and re-run until all pass. Keep the verification
        script in the repo as `verify-polish.mjs` (node) — do not commit
        screenshots or videos.
- [x] 8. Commit (clear message) and push to `master` on
      `github.com/angyi-cmyk/kiroween-frankenstein-arm`. Confirm the
      GitHub Pages deployment serves the new `index.html` (HTTP 200 and
      the new Demo button string present in the served bytes).
- [x] 9. Report back: files changed, verification evidence (self-test
      count, E2E positions, console-error count), the updated
      `devpost-draft.md` description for the user to paste into Devpost,
      and anything left for the user (YouTube re-record is optional and
      is the user's step — do not attempt it).
