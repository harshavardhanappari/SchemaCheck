# 02. Design

Diagram: [`diagrams/architecture.svg`](diagrams/architecture.svg).

## Principle
**The rules engine decides; the AI only explains.** The verdict is computed by deterministic code before any model is called. The model cannot change it, and anything the model writes is verified before it is shown.

## User journey
1. The applicant, or a volunteer, picks a scheme and enters details. They tick the documents they hold, and give the income certificate's issue date.
2. They press **Check application**.
3. They see one of three results: **Ready to submit**, **Not ready yet** (a list of fixable items), or **Not eligible** (why the scheme does not apply).
4. Each item says what was found, how to fix it, and which policy clause it comes from.
5. If the result is ready, they can submit. Otherwise they fix the items and check again.
6. Every check is saved and can be seen on the Saved applications screen.

## Components
| Part | Choice | Why |
|---|---|---|
| UI | React 18 + Vite | Fast to build and test; two screens only |
| API | Node 20 + Express | One language end to end; a small API |
| Validation | Zod, strict | Rejects bad input and unexpected fields at the boundary |
| Rules | Plain JS reading `schemes.json` | Deterministic, testable, auditable; a policy change is a data change |
| Data | MongoDB (Mongoose) | Applications and policy chunks as documents; simple to run locally |
| Retrieval | Local MiniLM embeddings, cosine similarity in Node | No API key, no data leaves the machine, no vector index needed at this size |
| LLM | Gemini (`gemini-3.8-flash`, configurable) | Only rewords; optional, with a template fallback |

## Data model
- `Application`: scheme, applicant (name, last four ID digits, date of birth, income, residency years), documents, verdict, status (`checked` or `submitted`), reasons, explanation, timestamps.
- `PolicyChunk`: scheme, clause id, text, embedder name, embedding.
- Mock registry and samples are JSON files in `server/mocks/`.

## AI design
- **Role:** rewrite engine reasons in plain language for a non-expert reader. It does not decide eligibility, choose documents, or decide what to cite.
- **Context it receives:** scheme name, verdict, reason codes, a generic rule sentence for each reason (no applicant figures), and the retrieved policy clauses. Nothing else.
- **What it never receives:** names, ID numbers, dates of birth, income or any free text typed by the applicant.
- **Output contract:** JSON with a summary and exactly one item per reason code.
- **Verification:** parse, schema check, code set equality, contradiction check against the verdict, link check. Any failure gives the template explanation and records the reason.
- **Citations** come from the engine's reason-to-clause map, not from the model.
- **Human in the loop:** the applicant or volunteer reads the result and decides whether to submit. The server refuses to submit anything that is not `ready`. A caseworker still reviews real submissions; that step is out of scope.
- Details, failure modes and evaluation: [`ai-design-note.md`](ai-design-note.md).

## Key decisions and alternatives considered
| Decision | Alternative | Why we chose this |
|---|---|---|
| Rules engine decides | Ask the LLM to judge eligibility | An LLM verdict is not repeatable or auditable, and a wrong "ready" costs the applicant weeks |
| RAG for citations | Paste whole policy into the prompt | Shorter prompts, and the cited clause is known and checkable |
| Local embeddings | Hosted embedding API | No key needed and no data sent out |
| Brute-force cosine | Vector database | A few dozen chunks do not need one. Revisit above a few thousand |
| Template fallback | Fail when the LLM fails | The check must work offline and when the model misbehaves |
| Store last four ID digits | Store the full ID | The app never needs the full number after the check |
| Mock registry and ticked documents | Real integrations and uploads | Out of scope. Clearly labelled as simulated |

## Access (simulated)
The hackathon brief asks teams to say how access is handled and allows a clearly identified simulation of identity. The app has two roles behind a signed session token: an **applicant** (anonymous, sees only their own checks, can check and submit) and a **reviewer** (needs a demo PIN, read-only, sees only submitted applications). The server enforces this on every route; the UI only hides what a role cannot use. This is a simulation: there are no accounts or passwords.

## Security and privacy
- Strict input schema, name character whitelist, 20 KB body limit, safe error messages.
- Signed session tokens (HMAC), 8 hour expiry, role checks on the server, ownership checks so one applicant cannot read another's checks.
- Rate limits per client, stricter on checks. Request log without bodies or addresses.
- Secrets only in `.env` (ignored by git); `.env.example` has placeholders.
- Synthetic data only.
- Sign-in is simulated, not real authentication (known limitation).

## Test approach
Unit tests for every rule and boundary; API tests for the full flow with an in-memory database; retrieval tests that the right clause comes back for every reason code; AI guardrail tests with a fake LLM covering failure, bad output, contradiction, an added link and prompt injection. See [`04-test-summary.md`](04-test-summary.md).
