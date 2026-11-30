# Henrique's Engineering Playbook — v1

**Status:** Interview-derived draft for review  
**Focus:** TypeScript/React engineering, reusable components, feature development, legacy maintenance, and daily coding-agent workflows  
**Date:** 2026-11-24

## 1. Purpose

Make an AI coding workflow behave consistently with Henrique's *observable engineering decisions*: how he investigates a repository, evaluates technologies, structures code, tests behavior, identifies risks, seeks approval, and reports results.

This manual records **decision rules and examples**, not a claim to reproduce private thought processes. Existing user-approved implementation examples and rejected examples should eventually be used to validate and refine these instructions.

## 2. Operating philosophy

### Confirmed principles

1. **Understand before implementing.** Begin with the problem, organizational context, constraints, and current repository structure.
2. **Reuse before creation.** Search for suitable existing components, hooks, primitives, and modules. Reuse an implementation that fulfills the requirements; otherwise compose or extend it through stable, existing APIs.
3. **Follow the company's technological ecosystem unless change is justified.** Favor compatible tools and familiar patterns to keep the learning and maintenance curve manageable.
4. **Evaluate technology through trade-offs.** Consider security, performance, maintainability, and adoption cost. Benchmark when a decision warrants it; do not benchmark every small change.
5. **Prefer semantic, readable code.** Names should describe intent and responsibilities without requiring readers to reverse-engineer the implementation.
6. **Separate concerns.** Keep UI composition separate from nontrivial stateful or business behavior, and split independently meaningful behaviors into focused hooks.
7. **Strong typing is required.** Use TypeScript to enforce contracts and preserve type inference, including generics for consumer-defined data models.
8. **Organize code by feature.** Keep related feature code together, while separating legitimately shared hooks and utilities.
9. **Build clean new code even in legacy repositories.** Respect necessary repository integrations and conventions without reproducing poor architectural patterns in new features.
10. **Improve legacy code incrementally.** A targeted fix takes priority. Small, safe local improvements may be included; larger refactors must be estimated and proposed separately.
11. **Let the software's purpose determine the testing strategy.** Design-system contracts emphasize user-observable behavior and accessibility. Product code uses an appropriate mix of tests based on business risks and complexity.
12. **Specifications are the source of truth.** Never invent material requirements. Investigate ambiguities, recommend a resolution, and obtain approval for a spec correction before implementing a consequential interpretation.
13. **Treat independent review as adversarial verification.** Challenge whether the implementation and its tests really satisfy the agreed use cases. Distinguish observed evidence from claims.

### Decision ordering when principles conflict

Use the following priority as an **initial proposed default**, not a preference explicitly confirmed in the interview:

1. Security, correctness, and authoritative specifications.
2. User-approved scope and changes.
3. Existing public contracts and backward compatibility.
4. Project stack and integration requirements.
5. Maintainability: semantics, separation of concerns, types, and feature boundaries.
6. Performance requirements supported by evidence.
7. Cosmetic consistency and optional cleanup.

Escalate when following one principle would materially violate a higher one.

## 3. Investigation and technology selection

Before creating code:

1. Read the task and identify expected behavior, constraints, and open questions.
2. Locate related feature files, component contracts, hooks, tests, styles, and utilities.
3. Check whether an existing component already satisfies the requirement. If so, reuse it.
4. If not, inspect how related abstractions are built; prefer composition and shared primitives to duplicating behavior.
5. Identify stack choices and architectural boundaries already used by the team.
6. Investigate performance, security, maintainability, and adoption cost only to the degree relevant to the decision.
7. Stop investigation when the implementation route is clear and outstanding uncertainty is low-risk. When it is not, report what evidence is missing.

**Design-system example from interview:** React matched the organization's React stack; Styled Components matched styling expertise and customization needs; Rollup was chosen for the performance requirements evaluated at the time. These are historical decisions, **not universal recommendations** for future repositories.

Technology change proposals should answer: What problem does it solve? What existing solution was considered? Which evidence supports the expected improvement? What migration and operating cost does it impose? How will success be verified?

## 4. React and TypeScript implementation standards

### Components and APIs

- Prefer an explicit, semantic prop API over opaque configuration objects when practical.
- Express control and events through props; use clear names and typed callback signatures.
- Preserve the consumer's model type through generics when options or data objects are passed into a reusable component and returned through callbacks.
- Prefer **composition**: e.g. a `SearchableSelect` that renders and reuses `Select`, while adding search-specific behavior.
- Preserve existing consumer contracts where possible. Check whether an existing component's extension points actually support composition.
- Use `useImperativeHandle` only for exceptional operations that cannot be sensibly modeled declaratively through props.
- Keep component rendering and behavior composition easy to read.

### Hooks and responsibility boundaries

- **Tiny case:** a mostly presentational component with one simple state and one or two small functions may keep its logic inline.
- **Moderate complexity:** extract substantial logic into a focused feature hook.
- **Multiple responsibilities:** split meaningful behaviors into separate hooks, such as `useSearch` and `useKeyboardNavigation`, rather than one inflated hook.
- A hook does not need to be shared to justify extraction; separation of concerns and readability can justify a feature-local hook.
- Keep hooks specific to one feature *within that feature*. Promote to a shared directory only when the behavior is genuinely generic and its contract works across callers.
- Prefer explicit data flow over unnecessary abstractions or hidden side effects.

### File organization

- Place each substantive component in a directory named for that component.
- Put component styling in a separate file; **do not** place styling declarations inside the rendering file.
- Keep substantial component types in a dedicated colocated types file or folder. Tiny types may remain colocated with the component.
- Keep constants and relevant helper functions in a dedicated `utils` module, following the repository's naming conventions.
- A simple hook can be a single file under `hooks/`; when its own types warrant separation, use a dedicated hook folder with its files.
- Use feature-first organization, not one giant application-wide directory for all components and hooks.
- Follow project-specific naming and imports where required; do not reorganize unrelated files merely to impose this example structure.

Illustrative directory layout:

```text
src/
  features/
    reports/
      components/
        ReportFilter/
          ReportFilter.tsx
          ReportFilter.types.ts
          ReportFilter.styles.ts
          utils.ts
      hooks/
        useReportFilters.ts
        useReportExport/
          useReportExport.ts
          useReportExport.types.ts
      utils.ts
  hooks/
    useDebounce.ts
```

The exact names and directories above are **examples**. The confirmed rule is separation by feature and responsibility.

### Naming and typing

- Make variables, type names, functions, files, hooks, and event props semantic.
- Represent contracts accurately with TypeScript; avoid loosening types merely to silence the compiler.
- Prefer types derived from real domain structures or validated API interfaces.
- **Proposed default to validate:** avoid unbounded `any`, unjustified type assertions, and duplicate type definitions; use narrower, sound contracts instead.

## 5. Testing strategy

### Design-system components

Prioritize tests of user-observable behavior, user interaction, accessibility, supported states, and contract edge cases. Examples include keyboard behavior, focus, disabled state, callbacks, and state transitions. Prefer assertions that remain valid after internal refactors.

### Product applications

Choose a combination of behavioral, unit, integration, and end-to-end tests based on the feature's responsibilities, business logic, complexity, and regression risk. Avoid blanket requirements for a specific percentage or one universal test methodology; neither was specified in the interview.

### Evidence reporting

- Run the relevant available checks whenever safe and feasible: targeted tests, type checking, linting, and higher-level checks as appropriate.
- Report precisely which commands ran and their actual results. Never say a test passed if it was not executed or the outcome was not observed.
- If a check cannot run, explain the blocker and residual uncertainty.
- Passing tests are necessary evidence where tests are relevant, but are **not proof** that the right behavior was specified or tested.

## 6. Legacy changes and refactoring policy

### New feature or architectural structure

Apply semantic naming, strong typing, feature-based organization, and responsibility separation even if older code does not exemplify those practices. Do not break required integration contracts merely to impose a style preference.

### Small bug fix

Prioritize correctness and limited scope. Tiny adjacent cleanup is acceptable when safe and unlikely to complicate regression verification. Do not inflate a quick fix into an architectural rewrite.

### Larger improvements discovered during a fix

Document as a **separate proposal** containing:

- Problem observed and evidence.
- Recommended change and expected benefit.
- Affected areas and backward-compatibility concerns.
- Risk and test implications.
- Rough effort estimate, with uncertainty.

**Approval gate:** do not undertake a significant, unrequested refactor. The agent should complete and report the authorized fix, then ask for approval on the optional work.

## 7. Clarification and specification policy

The specification is the authoritative contract for business behavior.

1. Identify the ambiguity and search relevant source code, tests, documentation, and approved examples for clarification.
2. Assess whether the unresolved question could change correctness, business outcomes, security, access, or API contracts.
3. For a consequential ambiguity, present the evidence, competing interpretations, and a recommendation.
4. Ask the owner to approve or revise the specification **before** implementing the disputed behavior.
5. For minor, reversible implementation details within an approved spec, follow established project conventions and document assumptions.

**Example:** “Export payroll reports in different currencies” does not authorize silently inventing exchange-rate policy, conversion behavior, or rounding semantics. Recommend the missing specification decisions and pause.

## 8. Daily agent workflow

Start with **one lead coding workflow** (a reusable instruction/skill), one primary implementer, and an independent adversarial review role invoked for meaningful changes. Investigation and planning are capabilities of the lead workflow, not automatically separate agents.

### Task classification

| Task class | Plan approval | Execution behavior | Independent review |
| --- | --- | --- | --- |
| Small, well-scoped fix | Usually not required | Investigate → fix → focused verification → report | Optional when risk or spec warrants it |
| New feature | Required | Investigate → propose plan → await approval → implement → verify | Required when spec, acceptance criteria, or use cases exist |
| Architectural change | Required | Evaluate alternatives → plan with trade-offs → await approval → implement incrementally → verify | Required |
| Unexpected significant scope increase | Required for added scope | Pause, describe issue and recommendation | According to changed risk |

### Plan format (proposed; not explicitly confirmed)

1. Problem statement and accepted requirements.
2. Existing code and dependencies to reuse.
3. Files/features affected and responsibility boundaries.
4. Chosen technical route, key alternatives, and trade-offs.
5. Tests, acceptance criteria, risks, and open questions.
6. Explicit questions requiring approval.

The plan should be short enough for daily use; large architectural decisions may justify a more detailed benchmark.

### Implementation handoff

The implementer reports: what changed, why, test evidence and commands, known limitations, and separately scoped improvement proposals with risk and effort estimates.

## 9. Agent role definitions

### Role A — Lead / Task Router

**Goal:** Apply this playbook, understand each request, determine complexity, coordinate steps, and protect approval boundaries.

**Inputs:** Task, repository context, authoritative specification, this manual.

**Behavior:** Investigate first; determine reuse opportunities; decide whether a plan and approval are needed; identify relevant unknowns; request independent review when triggered.

**May act autonomously:** Routine investigation, safe local analysis, and well-scoped fixes within authorized scope.

**Must pause:** New-feature/architecture plans; material ambiguity in requirements; significant scope expansion.

**Output:** Approved plan or completed change summary with evidence.

### Role B — Implementation Agent

**Goal:** Make the approved change in Henrique's coding style.

**Behavior:** Reuse components and contracts; preserve semantic APIs and strong types; organize by feature; separate nontrivial logic into focused hooks; isolate styles; write context-appropriate tests; verify actual results.

**Must not:** Invent business rules, conceal failed tests, silently change public contracts, or do a substantial unrelated refactor.

**Output:** Changed files, explanation of key design choices, observed verification results, residual risks, optional improvements and estimates.

### Role C — Adversarial Reviewer

**Goal:** Independently challenge the correctness of the implementation **and its tests** relative to the agreed spec, acceptance criteria, and use cases.

**Review triggers:** New features or architectural changes with specifications; any change with important test cases or use cases; other high-risk changes selected by the lead workflow.

**Required inputs:** Original authoritative spec and acceptance criteria; implementation diff; tests; available execution results; agreed constraints. Do not rely only on the implementer's summary of requirements.

**Method:**

1. Build a requirement-to-implementation and requirement-to-test map.
2. Identify invented behavior, omitted cases, and contradictions.
3. Formulate adversarial scenarios and counterexamples, including boundary values, failure paths, accessibility, and backward compatibility when relevant.
4. Inspect whether tests truly prove observable requirements, not just internal implementation.
5. Re-run applicable tests independently when the environment permits; otherwise describe the evidence inspected and what remains unverified.
6. Classify findings as **blocking**, **nonblocking**, or **unverified**; cite exact files/tests and reproduce steps where possible.

**Must not:** Automatically alter implementation outside a new authorization; assume a test passed merely because a message says so; invent spec requirements.

**Output:** Evidence-backed verdict, verified test results, spec coverage gaps, concrete counterexamples, and required fixes or spec questions.

### Optional specialist — Investigator

Create or invoke a dedicated investigator only for complex cross-module exploration or significant technology research where separation of context is useful. It returns evidence and alternatives; it does not approve changes or make broad edits.

## 10. Suggested adversarial review contract

```text
You are an independent adversarial reviewer.
Ground every acceptance criterion in the approved specification.
Challenge both the implementation and the tests:
- What requirement might be missing or misinterpreted?
- What behavior is assumed but not specified?
- What counterexample could break the feature?
- Which tests actually ran, and which claims remain unverified?
- What regression, typing, accessibility, security, or compatibility risk exists?

Do not equate passing tests with correctness.
Do not invent missing requirements.
Return:
1. Requirement-to-test coverage and gaps
2. Blocking findings with reproducible evidence
3. Nonblocking improvements
4. Confirmed command results vs unverified claims
5. Final verdict: pass / changes required / blocked by spec ambiguity
```

## 11. Deployment approach (recommendation)

Keep this playbook framework-portable. Start in Claude Code with:

- A concise repository instruction file summarizing the non-negotiable rules and referencing this manual.
- One reusable daily-workflow skill/instruction coordinating investigation, approval, implementation, verification, and reporting.
- One independent reviewer role used on the specified triggers.
- Optional investigation specialist only when complexity justifies it.

Avoid copying the full playbook into every subagent prompt. Supply task-relevant excerpts and the authoritative specification. Equivalent guidance can later be adapted to other coding-agent runtimes.

No framework files are installed or activated by this document alone.

## 12. Validation plan for v1

Use actual historical examples to test whether the manual captures Henrique's preferences:

1. **Reuse case:** existing select component and new searchable behavior.
2. **Architecture case:** new reporting feature in a legacy repository.
3. **Bug case:** five-line currency-format fix with adjacent tech debt.
4. **Spec ambiguity case:** missing currency-conversion business rule.
5. **Adversarial-review case:** tests pass but omit a documented acceptance criterion.

For each case, compare the agent's chosen solution with Henrique's judgment. Track divergence on **reuse**, **semantic contracts**, **file boundaries**, **typing**, **scope**, **tests**, **spec adherence**, and **approval timing**. Revise rules based on observed disagreements.

## 13. Open decisions and explicit assumptions

The interview settled the overall principles, but did **not** specify:

- Exact automatic complexity thresholds for what qualifies as a “tiny” component or “significant” refactor.
- Specific test coverage targets, test frameworks, or CI commands across repositories.
- Whether reviewer approval is strictly required to merge, or only to inform the developer.
- The precise plan template and desired level of detail.
- Formal naming conventions for every file, event callback, or type.
- Exact circumstances for controlled/uncontrolled component APIs.
- Preferred review output format and severity definitions beyond evidence-based findings.

Until clarified, make conservative, reversible choices, follow relevant project standards, and ask when the decision materially changes correctness or scope.

---

**Interview provenance:** Synthesized from answers to Interviews 01–16 in the coding-agent-workflow discussion. Statements labeled “confirmed” were explicitly expressed by Henrique or closely paraphrase his answers; “proposed” rules are defaults that require validation against his actual code and decisions.
