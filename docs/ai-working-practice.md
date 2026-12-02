# How we worked with AI while building

This note covers the *building* side: how an AI coding assistant was directed, constrained and checked. The AI inside the product is covered in `ai-design-note.md`.

## What we delegated, and what we did not

| Delegated to the assistant | Kept with the team |
|---|---|
| Scaffolding the Express, React and Mongo code from the design in `docs/02-design.md` | Choosing the problem, the three candidates and the parked ones |
| Writing and running tests, then fixing what they found | Deciding that the rules engine decides and the AI only explains |
| Repeated UI polish (type scale, motion, dark mode, Hindi strings) | Eligibility rules and policy wording (`server/rules/schemes.json`, `data/policies/`) |
| Drafting docs and the code walk-through `explainer.html` | What gets committed, pushed and tagged. Every push was approved by a person |
| Browser checks: accessibility scans (axe-core) and keyboard walks | Any real key, PIN or personal data |

## How we gave it direction
- **Design first, code second.** `docs/01-problem-framing.md` and `docs/02-design.md` were written and tagged (`stage1-complete`, `stage2-complete`) before the build. The assistant built from them rather than inventing scope.
- **Standing rules, stated once and held for the whole session:**
  - synthetic data only, never real personal data;
  - never commit secrets: keys live in the git-ignored `.env`, and `.env.example` holds placeholders;
  - commits are authored as the team member's own GitHub identity, with no assistant account details in the repo;
  - no push, commit or history rewrite without an explicit instruction, and no force-push.
- **Design references.** For the interface we pointed it at named design guidance (an app-screen design skill, a motion-design skill and a UI-polish skill) and asked it to follow them, instead of asking for "make it look nice". Motion rules we held it to: keep UI motion short, never animate keyboard actions, and respect reduced-motion settings.
- **Small, reviewable steps.** Work was split into commits that each have one purpose, for example the server, the client and the docs.
- **A living explanation.** `explainer.html` is updated with the code so that every member can read how each part works. This is how we prepare to explain any file to assessors.

## How we checked its work
- **Tests as the contract:** 133 automated tests (110 server, 23 UI). The assistant had to run them after each change and report failures as they were.
- **Recorded AI replies:** `server/evaluation/replies.js` holds good and bad model replies. They check that the verifier accepts honest wording and rejects contradictions, links, extra codes and over-long text.
- **Evaluation script:** `npm run evaluate` runs 20 cases and writes `docs/05-evaluation.md`.
- **Browser checks:** axe-core accessibility scans, a keyboard Tab-walk, and screenshots at phone, tablet and desktop widths.
- **Human review of diffs:** teammates' pushes were read before merging. A merge conflict was resolved by comparing both sides, not by taking one blindly.

## What went wrong, and what we changed
| What happened | What we did |
|---|---|
| The assistant first renamed the Gemini model in the README to one that was later found to be retired, then had to change it back after a live call | Model name is now one setting (`GEMINI_MODEL`), documented in `.env.example`. Docs are checked against a real call |
| Early Gemini retries made a check wait about 35 seconds | Added a 6 second timeout, one retry for server errors, no retry for quota errors, and a cache |
| Recorded-reply tests showed the verifier rejected JSON wrapped in a code fence | `verify()` now strips the fence. A test pins it |
| UI tests showed arrow keys on scheme tiles could throw, because React clears `currentTarget` after the handler | The group element is captured first. A test pins it |
| Accessibility scans found an unnamed progress bar, low-contrast labels and duplicate landmarks | Fixed, and re-scanned to zero violations |
| Hindi headings were squeezed by negative letter-spacing | Letter-spacing is reset for Hindi |
| A teammate's commit replaced the retrieval tests with Gemini client tests, dropping 15 checks | Restored them in `server/tests/retrieval.test.js`, leaving the teammate's tests in place |
| A Gemini key was pasted into a chat | Kept only in the git-ignored `.env`, never committed. Treated as exposed and to be rotated |

## What we would not delegate
- Deciding whether an applicant is eligible. That is deterministic code a person can read and test.
- Approving a push, a tag or a merge.
- Anything involving real personal data, real credentials or real government systems.

## Known limits of our AI-assisted process
- No live Gemini results were recorded because the free daily quota ran out. The evaluation uses recorded replies for the AI wording.
- The Hindi text has not been reviewed by a native speaker.
- No test with a real screen reader has been done. Accessibility was checked with automated scans and a keyboard walk.
