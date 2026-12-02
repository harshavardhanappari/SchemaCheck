# 01. Problem framing

Labels used throughout: **Given** (in the challenge brief), **Researched** (backed by a source we found), **Assumption** (chosen for this exercise), **Hypothesis** (we believe it, but it needs validation). We did not research external sources during the hackathon, so nothing below is labelled Researched.

## Sector assumption
**Assumption:** a public welfare-benefits office (pensions, scholarships, subsidies) serving individual applicants. The organisation, schemes and people are fictional. The three schemes in the prototype are invented and only loosely modelled on the kind of criteria such schemes usually have.Rules assumed because of the sector: an age band, an income ceiling, a minimum residency period, a fixed list of required documents, an income certificate that expires after 365 days, and an identity check against a registry.



## Candidate problems

### A. Applicants find out too late that an application was never going to pass
- **Who:** applicants, especially elderly, low-literacy and rural people; help-desk and NGO volunteers who fill in forms for others; caseworkers who receive applications that cannot succeed.
- **Why it may matter:** a rejection for a small fixable reason (a missing document, a name that does not match, an expired certificate) costs weeks and a restart. Hypothesis.
- **What supports it:** the brief describes a journey where information is "reviewed or processed" and the customer later "receives an outcome or a request for further action" (Given). That gap between submitting and learning the outcome is where the cost sits.
- **Assumed:** most rejections come from fixable paperwork or eligibility errors, not discretionary decisions.
- **Unknown:** the real share of rejections that are fixable, and how many applicants use assisted channels.

### B. Reviewers spend time on first-pass checks that a machine could do
- **Who:** caseworkers and reviewers.
- **Why it may matter:** time spent confirming that documents are present and consistent is time not spent on judgement calls. Hypothesis.
- **What supports it:** the brief says information "may be reviewed or processed" and that the process may involve "internal teams" (Given). Nothing says how heavy that load is.
- **Unknown:** how much review time is first-pass checking, what error rate is acceptable, and whether reviewers would trust a machine's first pass.

### C. Applicants do not know what happens next after submitting
- **Who:** applicants waiting for an outcome.
- **Why it may matter:** silence after submission produces repeat enquiries and anxiety. Hypothesis.
- **What supports it:** the brief lists "communicating with the customer" as part of the journey (Given).
- **Unknown:** how often applicants chase, and what status information the organisation already holds.

## Selected problem: A

**Problem statement.** An applicant, or the volunteer helping them, cannot tell before submitting whether an application will be rejected for a small fixable reason, so they learn weeks later with no clear explanation and have to start again.

**Why we chose it.**
- It is the earliest point in the journey, so a fix there removes cost for everyone downstream (the applicant and the caseworker), which B and C do not.
- The rules involved (age, income, residency, documents) can be written down explicitly, so the decision can stay deterministic and auditable. That fits the brief's advice to keep hard eligibility rules out of the AI.
- AI has a clear and bounded job: turning rule results and policy text into plain language a low-literacy reader can follow, with a citation.
- It can be built and tested end to end in the time available with synthetic data.

**Outcome that would show improvement.** Fewer applications submitted with a fixable defect. In the prototype we can only show the mechanism: every defect in our test cases is caught before submission and explained with a citation. We cannot measure a real change in rejection rates. Hypothesis.

**What remains uncertain.**
- Whether applicants would use a pre-check at all, and whether volunteers would trust it.
- Whether real scheme rules can be captured as explicit rules as cleanly as our fictional ones.
- Whether plain-language rewording actually improves understanding. We have not tested this with people.

## Parked problems

| Problem | Why parked | Next step |
|---|---|---|
| B. Reviewer first-pass checks | The same rules engine could serve reviewers, but we would first need real review workflows and an agreed tolerance for machine errors, which we cannot get in this exercise. | Interview reviewers about where time goes. Re-use the rules engine to pre-sort a queue, with a human making every decision. |
| C. Post-submission communication | It depends on status data from systems we do not have, and the AI value is mostly message wording, which is thinner than A. | Map the status events the organisation records, then draft status messages with the same verify-then-fallback pattern used here. |
