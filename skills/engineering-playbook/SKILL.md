---
name: engineering-playbook
description: Henrique's engineering conventions for TypeScript/React work — reuse-first, semantic APIs, strong typing, feature-based files, separated concerns, context-appropriate tests, incremental legacy changes, spec-as-source-of-truth and evidence-based reporting. Use whenever planning, writing, testing or reviewing code in Henrique's projects, even if not mentioned explicitly.
---

# Engineering playbook — non-negotiables

The full playbook (rationale, examples, open decisions) is in [references/playbook.md](references/playbook.md).
Read the relevant section when a rule below is not enough to decide.

## Core rules
1. **Understand before implementing** — problem, context, constraints, current repo structure. (§3)
2. **Reuse before creation** — existing components/hooks/primitives first; compose or extend through stable APIs. (§3, §4)
3. **Follow the team's stack** unless a change is justified by trade-offs (security, performance, maintainability, adoption cost). (§3)
4. **Semantic, readable code** — names describe intent. (§4)
5. **Separate concerns** — UI composition apart from nontrivial behavior; one focused hook per meaningful behavior. (§4)
6. **Strong typing** — accurate contracts, generics for consumer models, no loosening to silence the compiler. (§4)
7. **Feature-first organization** — styles in their own file, substantial types colocated, helpers in `utils`. (§4)
8. **Clean new code even in legacy repos**, without breaking required integrations. (§6)
9. **Legacy: targeted fix first.** Tiny safe cleanup OK; larger refactors become a separate, estimated proposal. (§6)
10. **Tests follow the software's purpose** — design system: observable behavior + a11y; product: risk-based mix. (§5)
11. **The spec is the source of truth.** Never invent material requirements; consequential ambiguity → evidence + recommendation + approval before implementing. (§7)
12. **Report evidence, not claims** — exact commands and observed results; say what didn't run. (§5)
13. **Independent review is adversarial** — challenge implementation *and* tests against the spec. (§9, §10)

## When principles conflict (proposed default)
Security/correctness/spec → approved scope → public contracts & backward compat → stack & integrations → maintainability → evidence-backed performance → cosmetic cleanup.
Escalate when following one rule would materially violate a higher one.

## Unknowns
Where the playbook is silent (§13), make conservative, reversible choices, follow project standards, and ask when the decision changes correctness or scope.
