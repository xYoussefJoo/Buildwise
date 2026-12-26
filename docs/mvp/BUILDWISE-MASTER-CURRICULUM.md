# Buildwise — Master Curriculum
**Version 1.0 proposal | 17 December 2026 | Phase 1A**

## 1. Product and levels
Mission: build engineering judgment in the AI era. Teach engineers how to select, critique, design, troubleshoot and verify; not syntax or passive tutorials. Entry prerequisite: ability to write a small web application and use basic Git. A learner's level is a skill recommendation, not a job title.

| Level | Competency | Challenge | Evidence |
|---|---|---|---|
| Junior | Understand and correctly apply concepts | A local visible issue or bounded design | Explain a choice, defect, fix and test |
| Mid | Evaluate trade-offs across components | Concurrency, real requirements, failures | Justify decisions and investigate with evidence |
| Senior (future) | Make adaptive system-wide decisions | Scale, reliability, organizational constraints | Defend a design, quantify assumptions, evaluate failure and reversal |

MVP offers Junior and Mid. Senior objectives and Go exercises are roadmap content, not launch promises. Learning path is guided, not a rigid six-month course. Security, testing, performance, communication and reflection cut across all pillars. Retain the eight mistake categories from Phase 0: security, data, design, testing, debugging, performance, tooling, communication.

## 2. Seven pillars

### CR — Code Review & Software Craftsmanship
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Clean Code | Identify unclear naming, duplication and misleading flow | Preserve behavior while refactoring; judge abstraction costs | Set maintainability and review boundaries |
| SOLID | Recognize responsibility and dependency issues | Decide when SOLID refactoring is justified | Resolve systemic coupling and interfaces |
| Design Patterns | Identify Strategy, Factory, Adapter, Observer | Choose a pattern or simpler alternative given change | Evaluate pattern misuse and migration trade-offs |
| Testing | Identify missing edge cases and weak assertions | Test races, retries and domain invariants | Define risk-based strategy across components |
| Security/performance | Spot authorization, input and query issues | Detect cross-tenant, cache, resource and concurrency problems | Evaluate threats and performance budgets |

Practice: realistic AI-written PRs. Findings include file/line, category, what is wrong, why, suggested fix and test. Never evaluate pattern usage merely for its own sake. Use Daily Diffs 002–005 from the existing repo after reviewer sign-off.

### DE — Data Engineering
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Models | Keys, relations, constraints, normalization | Denormalization and data ownership | Schema evolution across systems |
| SQL and indexes | Joins, filters, basic indexes | Query plans, hot paths and index cost | Workload-aware partitioning/migration |
| Storage choice | Relational vs document models | Compare access, consistency, constraints and cost | Polyglot persistence only where justified |
| Transactions/concurrency | Transaction boundaries and lost updates | Isolation, idempotency, contention and retries | Distributed consistency/recovery |
| Replicas/cache/queues | Why they exist | Staleness, invalidation, delivery, failure | Recovery and processing guarantees |

MVP: original order system scenario. Choose a storage model, sketch schema/constraints and justify trade-offs. Include a clear visual database comparison and practical task.

### TD — Technology Decisions
Teach selection and trade-offs, not language syntax. Compare workload, ecosystem, team skill, maintainability, operations and cost.
| Track | Ecosystem | MVP treatment |
|---|---|---|
| C#/.NET | ASP.NET Core, EF Core, testing and deployment | Active executable exercise track |
| TypeScript | Node.js, Next.js/React, appropriate backend frameworks | Active executable exercise track |
| Go | Go standard library HTTP, Chi or Gin as examples, concurrency and deployment | Shared comparative content; coding track deferred |

| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Language/runtime | Explain candidate strengths and constraints | Compare workload, team, deployment and libraries | Make strategic reversible decisions |
| Framework | Distinguish runtime, framework and library | Evaluate convention, overhead and operations | Govern standards and exceptions |
| ADRs | State choice and reason | Record alternatives, risk and revisit trigger | Reconcile stakeholder needs |

MVP: a small team delivers a service with specified requirements, timeline and workload. Compare all three ecosystems; write an ADR. Score reasoning, not which stack wins.

### SD — System Design
Use *Designing Data-Intensive Applications* (DDIA) as a thematic reference, not copied text, illustrations or assignments. Produce original teaching visuals and scenarios.
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Requirements/APIs | Features, constraints, endpoints and flow | Limits, explicit assumptions and failures | Balance conflicting needs |
| Boundaries | Modular small app | Modular monolith vs services | Team/deployment/ownership boundaries |
| Scale/performance | Load balancer, cache, queue | Estimate load, bottlenecks and backpressure | Capacity, cost and regional architecture |
| Reliability/consistency | Failure and fallback | Retry, idempotency, recovery, timeouts | Explicit guarantees and trade-offs |

MVP: fresh small-service design challenge with requirement constraints. Submit diagram, API, storage choice and failure scenario. Avoid duplicating sealed placement tasks.

### TR — Troubleshooting
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Investigation | Reproduce, observe, hypothesize, test | Separate symptom from root cause | Coordinate ambiguous multi-service investigations |
| Logs/metrics/traces | Read logs and simple trace | Correlate latencies, events and errors | Design observability and escalation |
| Performance/correctness | Locate bad query/state | Find race, cache, connection, retry issues | Mitigate and prevent across systems |
| Postmortem | Cause, fix, prevention | Evidence-based blameless postmortem | Prioritize systemic resilience |

MVP: existing double-booking incident in TS and .NET after senior review. Present logs/source and require root cause, evidence, fix and validation plan; no arbitrary member code execution.

### AE — AI & Agentic Engineering
A first-class pillar and a cross-cutting skill. Human-only placements must be distinguished from AI-allowed practice. Results require evidence, not trust in agent assertions.
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Prompt/context engineering | Goal, constraints, examples, acceptance | Target relevant repo context, avoid unsafe/redundant context | Context packages and governance |
| Spec-driven development | Break task into verifiable parts | Contracts, dependencies and tests before changes | Architecture and evaluation gates |
| Agents/tools/orchestration | Bounded task, verify tool output | Parallel subagents, file ownership, integration | Concurrency, risk, permission/cost balance |
| AI verification | Read generated diffs and test evidence | Detect plausible wrong output, add negative tests | Reproducible evaluation and quality policy |
| Security | Identify secrets/untrusted instructions | Least privilege, injection, data and consent | Governance and audit/recovery |
| Cost/quality | Avoid repetitive context | Choose workflow/model with quality, latency, cost evidence | Benchmark and set budgets |

MVP: original repo-change scenario; create lead-agent plan with two non-overlapping subagent assignments, exact file ownership, acceptance tests, privacy boundaries and final review. Evaluate a fictional misleading agent report. Works without paid AI calls. Buildwise's workflow can inspire the scenario without revealing private materials.

### EP — Engineering Practice & Assessment
| Topic | Junior | Mid | Senior (future) |
|---|---|---|---|
| Git/GitHub | Branch, commit, review | Conflict resolution, small changes, release safety | Collaboration policy |
| CI/CD | Read pipeline and test results | Checks, staging, rollback, release gates | Delivery/risk/resilience balance |
| Docker/deployment | Environment/container fundamentals | Configuration, secret boundaries and deployment | Recovery and operational architecture |
| Documentation | Clear README, PR description | ADR, postmortem, evidence-based review | Stakeholder communication |
| Assessment | Demonstrate bounded competence | Integrate competencies, defend decisions | System design defense under changing constraints |

MVP: review a proposed Git/CI release workflow and complete a small design capstone integrating requirements, design choices, tests and agent validation. Internal assessment/completion record only; certificates, proctoring, accreditation or public credentials require validation and explicit future policy.

## 3. MVP content inventory (target, not completed claims)
Phase 0 already has 15 privately generated specs: 9 daily-diff variants, 4 cohort placement forms and 2 incidents. Protect sealed cohort placement forms P1/P2 until cohort completion; don't use them in the app baseline or display them. Public 001 is for demonstration only. No publication without senior review and verified source refs.

| ID | Pillar | Track | Status and target |
|---|---|---|---|
| DEMO-001 | CR | TS | Existing reviewed non-baseline demo |
| DD-002 / DD-003 | CR | TS/.NET | 4 existing variants: import first, review sign-off |
| DD-004 / DD-005 | CR | TS/.NET | 4 existing mid variants: import next, sign-off |
| DE-01 | DE | Shared | Author order schema/storage decision exercise |
| TD-01 | TD | Shared | Author C# vs TypeScript vs Go ADR exercise |
| SD-01 | SD | Shared | Author original small service design |
| INC-06 | TR | TS/.NET | 2 existing incident variants, sign-off pending |
| AE-01 | AE | Shared | Author agent orchestration and verification challenge |
| EP-01 | EP | Shared | Author Git/CI release review |
| CAP-01 | EP | Shared | Author integrated mini-capstone |
| APP-PL-A/B-TS / APP-PL-A/B-DOTNET | Cross-pillar | TS/.NET | Author 4 fresh sealed, equivalent app placements; assign unseen baseline/retest |

Target: 20 evaluable exercise instances (8 Diffs, 2 incidents, 6 shared scenarios/capstone, 4 app placement forms), plus 1 public demo. Create 2 equivalent app placement forms per track for baseline and first retest; third form required before another valid retest. Existing exercise counts don't imply reviewed/published readiness.
First wave: DD-002/003, DE-01, AE-01, fresh placements. Second wave: DD-004/005, TD-01, SD-01, INC-06, EP-01, CAP-01. If bandwidth is limited, publish the review loop and two shared scenarios first; other content is visibly planned, not fake.

## 4. Content template and scoring contract
Every module must have:
- Stable ID, slug, pillar, topic, level, applicable track, prerequisites, estimated time, version, outcome and review status.
- Concise original explanation and a helpful visual (diagram, comparison, annotated code/trace); accessible text alternative.
- Real scenario, submission artifact, AI-allowed flag, time budget and what evidence is required.
- Private answer key/rubric, accepted alternatives, distractors where relevant, why/fix/test feedback.
- Senior technical/difficulty review, parity across tracks where applicable, privacy and accessibility checks. Draft, validated, approved, published are distinct.
- Feedback after finalized submission; missed category then reflection: what I missed, why, next action.

| Exercise type | Submission | Evaluation |
|---|---|---|
| Daily Diff | File/range/category/explanation per finding | Deterministic catches, misses, distractor alarms; separate explanation 0–2 |
| Decision scenario | Choice, reasons, trade-offs, reversal trigger | Existing design rubric 0–10, human pilot review |
| System/data design | Requirements, diagram, choices, failures | Design rubric 0–10, human review |
| Incident | Hypothesis, evidence, fix, prevention | Existing troubleshooting rubric 0–6, human review |
| Agentic task | Bounded plan, permissions and proof | Contextualized design rubric 0–10, human review |
| Capstone | Design, decisions, test and agent verification plan | Design rubric 0–10 with qualitative feedback |
| Placement | Unseen diff + short design response, human only | Catch rate and human design rubric baseline/retest |

Do not average different scales into a fictitious overall engineering score. Reviews measure specific skills. Tag actionable mistake categories and offer relevant next practice.

## 5. Content governance
AI drafts original content, senior engineers validate correctness and difficulty, founder approves publication. Apply Phase 0 private marker and pre-push checks; answer keys remain private/server-only. Verify framework-specific facts against official documentation when writing actual lessons. The cohort continues in parallel with the new product design; reuse public or cleared materials; never expose sealed placement data or participant responses. Keep the old curriculum's validation gates separate from technical MVP implementation.

**Pilot success:** learners practice regularly, demonstrate improved catch rate and design reasoning on comparable unseen tasks, and report feedback as useful. Publish sequentially after evidence, not all content at once.

