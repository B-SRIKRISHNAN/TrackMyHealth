# TrackMySugr - Master Requirements & Technical Decisions

This is the master requirements file for the TrackMySugr project. It serves as the project's single source of truth (SoT) and guarantees 100% repository portability. Any architectural or feature changes must be logged here first, cascading down to specific technical tasks.

---

## 1. Project Management Rules & Constraints

### A. Review Policy: Functionality-Level Summaries
- **Strict Rule**: When presenting updates for user review, the agent must **never** output pages of raw code changes or verbose line-by-line diffs in the chat conversation.
- **Review Format**: Updates must be presented at a **Functionality level**, summarizing:
  1. *What functionality was added/changed*.
  2. *Which technical decision or requirement it satisfies*.
  3. *How it was verified (the outcome)*.
  - Large file changes must be represented as a bulleted summary.

### B. Hierarchical Structure Rules
To bridge business goals and engineering implementation, the project is structured into a strict hierarchy. A change in a parent tier forces a cascading update to child tiers:

```
BUSINESS SIDE                          TECHNICAL SIDE
[EPIC]      ============ Maps to ====> [MODULE]        (Large decoupled systems/sub-modules)
  |                                      |
[STORY]     ============ Maps to ====> [FEATURE]       (Major component changes/overhauls)
  |                                      |
[TASK]      ============ Maps to ====> [FUNCTIONALITY] (Smallest testable code units)
```

### C. Spec-Driven Feature-Addition Protocol (Absolute Rule)
No design, coding, or editing task for a new feature can begin without first registering it in the requirements master file and extracting its child specifications. The exact protocol is:
1. **Business Definition**: Register the request under the Business side hierarchy (Epic ➔ User Story ➔ Task) inside [requirements_master.md](file:///c:/work/personal/agenticAI/multi-agent/TrackMySugr/specs/requirements_master.md).
2. **Technical Mapping**: Extract the corresponding Technical side hierarchy (Module ➔ Feature ➔ Functionality) inside [requirements_master.md](file:///c:/work/personal/agenticAI/multi-agent/TrackMySugr/specs/requirements_master.md).
3. **Task Specification**: Create a dedicated markdown spec file under `specs/` (e.g. `specs/02_landing_login.md`) specifying the exact inputs, UI layouts, logic functions, and verification steps.
4. **Code Execution**: Perform code edits and verify functionality only after steps 1–3 are committed and validated.

---

## 2. Core Hierarchy Definition (Modules & Features)

Below is the complete hierarchy split representing all requirements discussed to date.

### Module 01: Core Telemetry Tracker (Epic: Core Telemetry)
*Description: The baseline system to log and store health markers, medications, and steps.*
- **Feature 01: Glucose Logger (Story: Glucose Input)**
  - *Functionality 01.01.01*: Render a quick-log form for glucose levels with context tags (Fasting, Pre-meal, Post-meal, Bedtime).
  - *Functionality 01.01.02*: Save readings to local store and queue for database sync.
- **Feature 02: Medication & Insulin Logger (Story: Medication Input)**
  - *Functionality 01.02.01*: Log dosages for rapid-acting insulin, long-acting insulin, and oral medications (e.g. Glycomet/Metformin).
  - *Functionality 01.02.02*: Save dosages, names, and timestamps to the database sync layer.
- **Feature 03: Simple Step Counter (Story: Physical Activity Input)**
  - *Functionality 01.03.01*: Input steps taken (count and timestamp) as a simplified exercise proxy.
  - *Functionality 01.03.02*: Store steps locally and queue for database sync.

### Module 02: AI Nutrition Analysis (Epic: AI Parsing Engine)
*Description: Image-to-nutrition parsing pipeline utilizing client-side keys and cloud APIs.*
- **Feature 01: Multi-Photo Meal Uploader (Story: Visual Meal Entry)**
  - *Functionality 02.01.01*: File uploader supporting drag-and-drop for up to 3 meal images.
  - *Functionality 02.01.02*: Client-side image preprocessing (metadata stripping, canvas scaling).
- **Feature 02: Model-Agnostic AI Client (Story: Automated Nutrient Estimation)**
  - *Functionality 02.02.01*: Bridge adapter implementing direct client-side requests to Gemini/OpenAI using locally stored keys.
  - *Functionality 02.02.02*: Parse LLM text response into structured JSON (calories, carbs, protein, fat).

### Module 03: Correlation & Analytics Dashboard (Epic: Insights Engine)
*Description: Clinical correlation, trend visualizations, and craving recommendations.*
- **Feature 01: Glucose Trend Visualization (Story: Interactive Charts)**
  - *Functionality 03.01.01*: Render dynamic, responsive inline SVG line charts mapping glucose readings.
  - *Functionality 03.01.02*: Display target guide zones (normal, hypo, hyper) using CSS color parameters.
- **Feature 02: Predictive Portion Advisor / Craving Helper (Story: Craving Portion Estimation)**
  - *Functionality 03.02.01*: Compute Carbohydrate Sensitivity Factor (CSF) from historical readings.
  - *Functionality 03.02.02*: Calculate active Insulin-on-Board (IOB) using a 4-hour exponential decay curve and active oral medication window (e.g. Glycomet active duration).
  - *Functionality 03.02.03*: Solve safe portion size (grams) for cravings taking into account current blood sugar, target post-meal benchmark, IOB, active oral meds, and step counts.
  - *Functionality 03.02.04*: Show strict, clear warning messages on UI if craving ingestion raises high risk for hypoglycemia (insulin stacking) or hyperglycemia (excess carbs).

### Module 04: Authentication & Sync Engine (Epic: Onboarding & Sync)
*Description: SSO and data upsert layers.*
- **Feature 01: Supabase Google SSO (Story: One-Click Authentication)**
  - *Functionality 04.01.01*: Native Google OAuth SSO button integration.
  - *Functionality 04.01.02*: Database row-level security (RLS) policies based on user UUID.
- **Feature 02: Timestamp-Based Synchronization (Story: Offline Sync)**
  - *Functionality 04.02.01*: Perform database upserts (insert-or-update) using local timestamp keys as the unique identifier.
  - *Functionality 04.02.02*: Handle query errors, displaying warnings to the user if sync attempts fail.
- **Feature 03: Landing and Authentication Page (Story: Landing & Authentication Screen)**
  - *Functionality 04.03.01*: Render a premium landing page explaining app value propositions (AI nutrition estimation, craving calculator, trend reports) for unauthenticated users.
  - *Functionality 04.03.02*: Display a visually striking login/signup panel with a Google SSO button and magic-link fallback.
  - *Functionality 04.03.03*: Enforce authentication checks, blocking access to all tracker views and redirecting anonymous users to the landing/login view.


### Module 05: Reports & Notifications (Epic: Medical Reports)
*Description: Summary report generation and email stubs.*
- **Feature 01: Summary Report Generator (Story: Metabolic Summary)**
  - *Functionality 05.01.01*: Compile average blood sugar, TIR %, active insulin, and step counts into a simple single-paragraph text summary.
- **Feature 02: Email Report Stub (Story: Scheduled Emailing)**
  - *Functionality 05.02.01*: Create an email reporting endpoint stub (mock client-side trigger) that outputs a console simulation log or mock email sent dialogue box.

---

## 3. Active Technical Decisions Log

These decisions represent global architectural constraints. Any changes here cascade to all modules:

| Decision ID | Area | Decision Details | Cascade Impact |
| :--- | :--- | :--- | :--- |
| **TD-01** | Database | **PostgreSQL (Supabase)**. All telemetry logs must be stored in tables (Readings, Meds, Meals, Benchmarks) with foreign-key integrity. | DBService must utilize Postgres queries/Supabase client libraries. |
| **TD-02** | Auth | **Supabase Auth + Google SSO**. Primary login via Google OAuth, fallback to magic link. | Render mock OAuth controls on Day 1, hook up to Supabase client on Day 2. |
| **TD-03** | AI Key | **Client-Side Keys**. API keys must be inputted by the user in settings and stored strictly in browser `localStorage`. Calls go directly to the API from the browser. | LLM client must read keys locally; no backend proxy server for keys. |
| **TD-04** | Visuals | **Pure SVG / CSS Charts**. Visual trends must be generated using inline SVG tags and CSS variables. | Avoid heavy external charting dependencies in the SPA. |
| **TD-05** | SLO | **95% Availability / 4.0s Latency (p95)**. | Telemetry dashboard must track requests relative to these targets. |
| **TD-06** | Sync | **Timestamp-Based Upserts**. Offline records will be merged by unique ISO timestamps to resolve conflicts. | DBService sync function must use SQL `ON CONFLICT (timestamp) DO UPDATE` or local equivalence. |
| **TD-07** | Agent Framework | **Vanilla ES6 Classes (Initial) ➔ Vercel AI SDK (Scaling)**. | Codebase begins with zero dependencies; will use `ai` package when multi-agent capabilities are required. |
| **TD-08** | Telemetry Tooling | **Local Storage (Initial) ➔ Postgres/Supabase Logs & Langfuse (Scaling)**. | Telemetry logged inside `localStorage` on Day 1; migrated to Postgres tables and Langfuse in later phases. |

---

## 4. Architectural Analysis: Hierarchy, Portability & Hallucination

### A. Comparison with Industry Standards
- **Agile/Scrum Alignment**: The Business side split (Epic $\rightarrow$ Story $\rightarrow$ Task) directly mirrors product management standards (Jira, Azure DevOps).
- **Clean Architecture & DDD (Domain-Driven Design)**: The Technical side split (Module $\rightarrow$ Feature $\rightarrow$ Functionality) matches component-based software engineering. A **Module** represents a Bounded Context, a **Feature** represents a use-case interactor, and a **Functionality** represents a service method or SQL transaction.
- **Ubiquitous Language**: Mapping Business to Technical structures ensures that engineers and product owners speak the same language. "Portion Advisor" is a Story on the business side and a Feature component on the codebase side.

### B. Satisfying the Portability Requirement
- **Zero External Dependencies**: By hosting this requirements hierarchy and technical decisions log inside a markdown file in the repository root, the project is completely self-documenting.
- **Instant Context Rebuilding**: If this folder is moved to a new system or given to a different agent, the new system/agent can parse this file and immediately understand the project state, active decisions, and requirements without needing access to closed Jira instances or database states.

### C. Reduction of LLM Hallucination
- **Context Containment**: LLM hallucination is primarily caused by loose prompts and bloated contexts. By limiting the task scope to a single **Functionality** (e.g. `Functionality 03.02.02`), the developer agent is fed only the specifications of that particular unit, drastically reducing scope creep and variable misinterpretation.
- **Decision Invariance**: The "Technical Decisions Log" acts as a compiler constraint. If the agent tries to write a MongoDb query or use Tailwind CSS, it will immediately conflict with `TD-01` and `TD-04` defined here, raising an assertion error.
