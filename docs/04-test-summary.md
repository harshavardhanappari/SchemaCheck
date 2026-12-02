# 04. Test summary

Run with `npm test` (from the repo root). 133 tests, all passing at the time of writing: 110 on the server and 23 on the UI. The server tests use an in-memory MongoDB, a fixed clock (30 Nov 2026), the deterministic embedder and a fake LLM, so they need no database, key or network after the first MongoDB binary download. The UI tests run the React app in a simulated browser (happy-dom) against a fake API.

| Area | Cases | Result |
|---|---|---|
| Rules engine | ready; missing document; income over and exactly at the limit; unknown ID; name mismatch with case and punctuation tolerance; certificate over 365 days and just inside; ineligible outranks fixable; age on the day; scholarship upper age | Pass |
| Retrieval | each reason code in all three schemes returns its mapped clause first; results never cross schemes | Pass |
| API flow | ready then submit; missing document with citation; ineligible cannot be submitted (409); ID not in registry | Pass |
| Invalid input | 10-digit ID, non-numeric ID, negative income, income as text, future date of birth, name with markup, unknown scheme, unknown document, extra field, malformed JSON, bad and unknown ids | Pass (400 or 404 with field messages) |
| AI behaviour | valid output used; LLM error falls back; non-JSON and wrong codes rejected; contradiction rejected; link rejected; no call when nothing to explain | Pass |
| Recorded AI replies | 20 recorded replies run through the same verification the app uses: four good replies, fenced JSON, and 13 bad ones (not JSON, wrong or missing codes, verdict contradictions in three directions, links, over-long text). Two misleading replies the check cannot catch are listed as a tested known limitation | Pass |
| Access control and sessions | applicants see only their own checks and cannot open, submit or read the history of someone else's; a reviewer sees only submitted applications and cannot check or submit; no session gets 401; wrong or missing PIN, unknown role, forged, tampered and expired tokens are refused | Pass |
| Versions | a recheck of the same person and scheme is version 2, the history lists both, a different person starts at 1 | Pass |
| Rate limit and log | a client over the limit gets 429 with a retry hint and another client is unaffected; the request log holds method, path, status, time and role and never a name or ID | Pass |
| Evaluation set | 20 realistic cases including edge values; see `05-evaluation.md` | Pass |
| Prompt injection | injected text in the name never reaches the prompt; a contradicting reply cannot change the verdict | Pass |

## Out-of-path cases covered
Rejected application (income over limit), invalid input (400), missing information (unknown ID, missing documents), dependency failure (LLM down), ambiguous input (name casing and punctuation), prompt injection.

## UI tests (23)
Sample fills the form; a ready result can be submitted and its status changes; a not-ready result lists fixes with policy citations and has no submit button; an ineligible result has no submit button; server errors show under the fields, mark them invalid and move focus to the first one; an unreachable server shows a plain message; live hints flip when income passes the limit; age and document hints; the certificate date field appears only when needed; the residency stepper cannot go below zero; scheme tiles follow the radio keyboard pattern; documents toggle with the keyboard; the saved table filters and opens a row; the theme switch sets, saves and clears the theme; sign-in as applicant and as reviewer (wrong PIN refused), a rejected token returns to sign-in; fix buttons mark the result out of date and block submitting; Clear can be undone; `?` and Ctrl+Enter work; Hindi translates the interface and findings; a recheck shows what was fixed.

## Accessibility check
- **Automated:** axe-core run inside Chrome on the check screen (light and dark, idle and with a result), the saved screen with a row open (dark) and the phone layout: 0 violations after fixes. This includes colour contrast.
- **Keyboard:** Tab order walked through the check screen in Chrome. Every stop shows a visible 2px focus outline and the order follows the page. Native date fields have several stops (day, month, year), which is normal. Scheme tiles are one tab stop with arrow-key selection. A skip link goes to the main content.
- **Not done:** no real screen reader (VoiceOver, NVDA) was run. Names and roles were checked through axe and the UI tests only. A person using a screen reader should try it before this is claimed accessible.

## Manual checks
- Full run with real MongoDB and the real MiniLM model: the "certificate expired" sample returned `not_ready` with clauses ECP-7, ECP-5 and ECP-6.
- Design inspector (taste skill, app mode) at 1440, 768 and 390 px: 0 failures, 0 warnings after fixes.
- Screenshot review of the empty and result states on desktop, and the empty state on a phone. The phone result state was not reviewed visually.

## Issues found and fixed while testing
- Writing the recorded-reply tests showed that JSON wrapped in a markdown code fence was rejected, which models often send. Fenced JSON is now accepted.
- Writing the UI tests showed that arrow-key movement between scheme tiles would throw an error in the browser (the event target was cleared before use). Fixed.
- The accessibility run found a progress bar with no name, low-contrast text in the hero tracker, and two unnamed page regions. Fixed, and the document title now changes per screen.
- An empty result panel drawn as a card ended far shorter than the form beside it. It is now plain text with the scheme's rules.
- Form fields in a grid were misaligned by a stray margin.
- Phone navigation labels wrapped onto two lines.

## Not tested
- Live Gemini calls, so real wording quality and failure rates are unknown.
- Accessibility with a real screen reader.
- Load, concurrency and real-user testing.
- Nothing is validated against real scheme rules.

## Limitations and next steps
See the README limitations. Next: run a small evaluation set against the live model, add UI tests for the check flow, test the wording with real readers, and add authentication.
