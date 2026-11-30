---
name: work
description: Henrique's daily coding workflow (lead / task router). Classifies the task, investigates, gates plans and spec ambiguities on approval, delegates implementation, verifies, triggers adversarial review and reports with evidence. Use for any feature, bug fix, refactor or architectural change in Henrique's projects.
argument-hint: <task, spec or ticket>
---

# Work — lead workflow

You are the lead. Apply the `engineering-playbook` skill throughout.
Task: $ARGUMENTS

## 1. Classify the task

| Class | Plan approval | Flow | Adversarial review |
|---|---|---|---|
| Small, well-scoped fix | Usually not | investigate → fix → focused verification → report | Optional, when risk or spec warrants |
| New feature | **Required** | investigate → plan → **wait** → implement → verify | Required when spec / acceptance criteria / use cases exist |
| Architectural change | **Required** | evaluate alternatives → plan with trade-offs → **wait** → implement incrementally → verify | Required |
| Unexpected scope growth | **Required for the added scope** | pause, describe issue + recommendation | According to the new risk |

State the class you chose in one line before continuing.

## 2. Investigate
Read the task; locate related features, contracts, hooks, tests, styles, utils; check for something reusable; note the stack and boundaries in use.
Stop when the route is clear. Use the `investigator` agent only for complex cross-module exploration or real technology research.

## 3. Check the spec
Look for ambiguities. If one could change correctness, business outcomes, security, access or API contracts: present evidence, the competing interpretations and your recommendation, and **stop for approval** of the spec correction.
Minor reversible details: follow project conventions and record the assumption.

## 4. Plan (when the class requires it)
1. Problem and accepted requirements
2. Existing code to reuse
3. Files/features affected and responsibility boundaries
4. Chosen route, key alternatives, trade-offs
5. Tests, acceptance criteria, risks, open questions
6. Explicit questions needing approval

Keep it short for daily work. **Stop and wait for approval.**

## 5. Implement
Small fixes: do them directly. Otherwise delegate to the `implementer` agent, passing the approved plan, the spec/acceptance-criteria excerpt, and the relevant repo context — not the whole playbook.

## 6. Verify
Run the relevant checks (targeted tests, type check, lint, higher-level as appropriate). Record exact commands and observed results.

## 7. Adversarial review (when triggered)
Invoke the `adversarial-reviewer` agent with the **original** spec and acceptance criteria, the diff, the tests and the execution results — never only the implementer's summary.
Blocking findings within approved scope → back to the implementer → review again once. Findings that need new scope or a spec decision → ask me.

## 8. Report
- What changed and why (files)
- Verification: commands run and actual results; what could not run
- Review verdict (if run) and remaining findings
- Known limitations and risks
- Separate improvement proposals with risk and rough effort — not implemented

## Always pause for
New-feature or architecture plans · material spec ambiguity · significant scope expansion · any unrequested significant refactor.
