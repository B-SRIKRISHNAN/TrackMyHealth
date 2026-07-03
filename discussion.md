# TrackMySugr - Brainstorming and Discussion Log

This file serves as a living document to log our design decisions, requirements analysis, architectural brainstorming, and implementation progress for **TrackMySugr**, an AI-powered nutrition and blood glucose tracking application.

---

## 1. Project Vision & Core Features

TrackMySugr is designed to help users (particularly those managing diabetes, pre-diabetes, gestational diabetes, or general metabolic health) log and correlate their key metabolic indicators.

### Core Modules
1. **Log Management**:
   - **Medicines & Insulin**: Track dosages, types (e.g., long-acting vs. rapid-acting insulin, oral medications), and timestamps.
   - **Sugar Readings**: Log blood glucose levels with timestamps and context (e.g., Fasting, Pre-meal, 1-hour Post-meal, 2-hour Post-meal, Bedtime).
   - **Meals**: Log meals with timestamps and details.
2. **AI-Powered Nutrition Analysis**:
   - **Multi-Photo Upload**: Allow uploading one or more photos of a meal to improve identification accuracy.
   - **AI Parser**: Analyze images to identify food items, estimate portion sizes, and calculate calories, macronutrients, and key micronutrients.
   - **User Verification**: Present AI findings as a modifiable draft list of items, allowing the user to adjust portion sizes or swap items if the AI misidentifies them.
3. **Correlation & Analytics Engine**:
   - Correlate insulin/medication timestamps with meal times and subsequent blood sugar readings.
   - Analyze how specific meals (carbohydrate load, glycemic load, fiber content) affect post-prandial (post-meal) blood sugar spikes.
   - Generate trend lines, time-in-range (TIR) metrics, and average glucose levels.
4. **Benchmarks & Templates**:
   - **Custom Benchmarks**: Set personalized targets for daily calories, target blood glucose ranges (e.g., fasting < 100 mg/dL, post-meal < 140 mg/dL), and macronutrient targets.
   - **Preset Templates**: Provide default templates based on standard medical guidelines:
     - *Type 2 Diabetes (Standard)*: ADA-aligned targets.
     - *Type 1 Diabetes*: Focus on insulin-to-carb ratios and flexible targets.
     - *Gestational Diabetes (Pregnancy)*: Stricter glucose targets to ensure fetal health.
     - *General Metabolic Fitness / Low-Carb*: Focus on weight management and carb restriction.
5. **Predictive Portion Advisor ("Craving Helper")**:
   - Recommend portion sizes for specific food cravings (e.g., milk chocolate, pizza) to satisfy cravings while preventing blood glucose levels from breaching target benchmarks.


---

## 2. Initial Development Stages: Nutrient & Outcome Definitions

To ensure a flexible yet robust data structure, we will define a clear phase-based roadmap for nutrient tracking and outcome measurement.

### A. Phase-Based Nutrient Tracking

| Phase | Nutrients | Rationale |
| :--- | :--- | :--- |
| **Phase 1: Core Macro & Glycemic Control** | - Calories<br>- Carbohydrates (Total)<br>- Fiber<br>- Protein<br>- Fat (Total) | **Carbohydrates** directly impact blood sugar levels. **Fiber** slows glucose absorption. **Protein** and **Fat** affect satiety and digest rate. |
| **Phase 2: Advanced Glycemic & Cardio Indicators** | - Added Sugars<br>- Sodium<br>- Saturated Fat<br>- Glycemic Index/Load (Estimated) | Added sugars cause rapid spikes. Sodium and saturated fats are critical for cardiovascular health, which is highly linked to diabetes management. |
| **Phase 3: Micro-nutrients & Metabolic Co-factors** | - Potassium<br>- Magnesium<br>- Vitamin D<br>- Calcium | Magnesium and Potassium play key roles in insulin sensitivity and blood pressure regulation. |

### B. Measurable Outcomes (Metrics)

We will measure and visualize the following key outcomes:
1. **Glycemic Control**:
   - **Average Blood Glucose**: Daily, weekly, monthly averages.
   - **Time in Target Range (TIR)**: Percentage of readings within the user's defined target benchmark.
   - **Post-Prandial Excursions**: The difference between pre-meal and post-meal glucose readings.
2. **Nutritional Adequacy & Balance**:
   - **Macronutrient Split**: Carbs/Protein/Fat distribution relative to daily targets.
   - **Fiber Intake**: Tracking progress toward daily fiber goals (crucial for dampening glucose spikes).
   - **Calorie Balance**: Calorie intake versus calculated/targeted baseline.
3. **Correlation Insights (The "Why")**:
   - Identify "high-spike" foods specific to the user.
   - Identify optimal timing of rapid-acting insulin relative to meals (e.g., pre-bolus effectiveness).

### C. Feasibility Study: Glycemic Spike Modeling & Portion Advising ("Craving Helper")

Predicting glycemic outcomes and recommending portion limits for cravings (e.g., chocolate, pizza) is **highly feasible** and provides significant clinical utility. We can implement this through a tiered modeling approach.

#### 1. Mathematical Feasibility: User-Specific Glycemic Coefficients

For any given user, the system can compute their personal **Carbohydrate Sensitivity Factor (CSF)** (measured in mg/dL glucose rise per gram of carbohydrate consumed) from historical logs:

$$\text{CSF} = \frac{\text{Post-Meal Glucose} - \text{Pre-Meal Glucose}}{\text{Carbohydrates consumed (grams)}}$$

Once the CSF is established, we can calculate safe portions for a new food craving:

* **Step 1: Calculate Target Margin**: 
  Determine the maximum safe rise in glucose before breaching the post-meal target:
  $$\Delta G_{\text{safe}} = G_{\text{target}} - G_{\text{current}}$$
* **Step 2: Estimate Glycemic Load (GL) Impact**:
  Different foods rise blood sugar at different speeds depending on their Glycemic Index (GI), fiber, fat, and protein content. We define a buffering modifier $\text{GI}_{\text{factor}}$ (e.g., $1.0$ for white bread, $0.6$ for dark chocolate due to fat buffering).
* **Step 3: Solve for Maximum Carbohydrates ($C_{\text{max}}$)**:
  $$C_{\text{max}} = \frac{\Delta G_{\text{safe}}}{\text{CSF} \times \text{GI}_{\text{factor}}}$$
* **Step 4: Solve for Safe Portion Size**:
  If the coveted food contains $g_{\text{carbs}}$ of carbohydrates per $100\text{g}$, the safe portion size in grams is:
  $$\text{Safe Portion (grams)} = \frac{C_{\text{max}}}{g_{\text{carbs}}} \times 100$$

#### 2. Implementation Scenarios

##### Scenario A: Simple Heuristic Model (Local, Private, Immediate)
* The app calculates CSF by taking a rolling average of the user's past 10 logs (specifically looking at meals where they logged both carbs and a pre/post glucose reading).
* It uses a local database of common foods to pull carbohydrate densities and applies hardcoded glycemic indices.
* **Pros**: Works offline, completely free, runs instantly, preserves total privacy.

##### Scenario B: AI-Assisted Context Simulation (Cloud-Based, Adaptive)
* When a user inputs a craving (e.g., "I want chocolate cake"), the client sends the craving alongside the user's last 7 days of logs (meals, insulin, glucose curves) to the Gemini API.
* Gemini simulates the physiological response, taking into account complex variables (e.g., "You have active insulin on board from 1 hour ago", "Your body handles carbs better in the mornings than evenings", "Adding 10g of almonds will buffer this spike").
* Gemini returns: "A standard slice (80g) will likely spike you to 170 mg/dL. We suggest a 30g portion (approx. 2 bites) which will keep you under your 140 mg/dL limit. Tip: eat it right after a high-fiber lunch to buffer the absorption."
* **Pros**: Highly personalized, accounts for insulin-on-board (IOB) and meal pairing, provides empathetic coaching.

> [!WARNING]
> **Safety and Regulatory Compliance (Medical Disclaimer)**:
> Since glycemic response is highly variable and insulin dosage calculations carry risk, this feature must include a prominent legal disclaimer: *"This is an educational estimator based on historical data. It does not replace medical advice or prescription instructions. Always consult your doctor for insulin titration."*

---

## 3. Technology Stack, Database, & Core Architecture

To guarantee **deployment readiness from day 1** with zero hosting costs, high scalability, and robust analytics, we suggest the following unified stack:

### A. Database Choice: Relational PostgreSQL (Supabase / Neon DB)

We recommend **PostgreSQL** (specifically **Supabase** or **Neon DB**) over NoSQL (like MongoDB) or Graph databases (like Neo4j) for several solid reasons:

1. **Relational Structure**: Health logs have clear entities (Users, Glucose Readings, Medications, Meal Logs) that are strictly tied to one another. Referential integrity (foreign keys) prevents dangling logs and data corruption.
2. **Analytical Capabilities**: Calculating metabolic statistics like Time-in-Range (TIR), rolling averages, standard deviation, and daily carb totals requires complex aggregations. PostgreSQL is highly optimized for analytical SQL queries (window functions, CTEs) which are sluggish and complex to write in NoSQL.
3. **Unified Free Ecosystem (Supabase)**:
   - **Postgres Database**: 500MB free storage (sufficient for millions of rows of text logs).
   - **Authentication**: Fully managed sign-up/login, with native support for **Google SSO** out of the box for fast onboarding.
   - **Storage**: Free bucket storage to host the meal images.
   - **Edge Functions**: Node/Deno serverless runtimes to host the Gemini API connection securely.
   - NoSQL or Graph databases would require multiple distinct third-party subscriptions, breaking the "zero-cost hosting" goal and adding integration complexity.

### B. Authentication & Quick Onboarding
* **Google SSO (OAuth)**: Implemented through Supabase Auth, enabling users to register/login with 1 click.
* **Fallback Magic Link**: Passwordless sign-in via email.

### C. Visualizations & Interactive Reports
* **High-Fidelity Graphics**: We will implement dynamic charts using a lightweight responsive library like **Recharts** (React) or direct SVG components for the frontend.
* **Core Dashboards**:
  - *Glucose Trend Line*: Interactive line chart with colored zones matching target ranges.
  - *Macronutrient Breakdowns*: Pie/Donut charts representing carb, fat, and protein splits.
  - *Weekly Analytics Summary*: Visual distribution bars comparing insulin timing to glucose response.

### D. Scheduled Email Reporting (Future Phase)
* **Email Engine**: A free-tier SMTP or API-driven mailing service like **Resend** or **SendGrid** (up to 3,000 - 10,000 free emails per month).
* **Automated Cron Jobs**: Scheduled serverless jobs (e.g. Vercel Crons or Supabase pg_cron) trigger weekly/monthly PDF or HTML report generations containing the user's glucose average, TIR, and insights, mailing them to the user or their physician.

### E. POC Stack Comparison: Streamlit vs. JavaScript

For building our Proof of Concept (POC), we evaluated **Streamlit (Python)** against **JavaScript (React/HTML5)** under the project requirements:

| Criteria | Streamlit (Python) | JavaScript (SPA / React) |
| :--- | :--- | :--- |
| **Development Speed** | **Fastest** for simple forms and basic data display. | Moderate (requires layout and state wiring). |
| **Visual Aesthetics (Aesthetic Target)** | **Poor.** Extremely rigid, template layouts. Hard to implement premium glassmorphic/custom styles. | **Excellent.** Complete CSS freedom. Easy to build state-of-the-art dark/light custom UI. |
| **Google SSO Integration** | **Complex.** Streamlit does not natively support OAuth redirects without custom headers or proxy backends. | **Seamless.** Native SDKs (e.g., Supabase Auth client) allow simple 1-click Google sign-in. |
| **Client-Side Privacy** | **Server-bound.** All inputs, images, and keys flow to the hosting server backend. | **Local-first.** Direct client-to-API requests; keys are stored safely inside local browser memory. |
| **Mobile Experience** | Boxy layout, responsive but lacks a native mobile app feel. | Highly custom and responsive; easily adapted for touchscreens and camera feeds. |

**Verdict**: While Streamlit is excellent for purely internal Python dashboards, **JavaScript (HTML/CSS/JS or React) is strongly recommended** for TrackMySugr. A web app requires premium aesthetics to command user trust for medical tracking, needs client-side storage to protect API keys/data, and requires Google SSO integration, which is native in JS ecosystems.

### F. Portability: Transitioning to React/Next.js & Mobile Apps

To safeguard your codebase for future scaling (whether that means moving to a React framework like Next.js or building native iOS/Android apps), we adopt a **highly decoupled layer architecture**:

```mermaid
graph TD
    UI[UI Views: HTML/CSS or React Components] -->|Declares interaction| Controller[UI Controller Layer]
    Controller -->|Calls API| Service[Core Business Logic: ES6 JS Services]
    Service -->|Executes DB CRUD| Database[Database Layer: LocalStorage or Supabase]
    Service -->|Executes LLM Prompt| AI[AI Layer: Gemini/OpenAI Adapters]
```

1. **Complexity of Transitioning to React / Next.js (Low-to-Moderate)**:
   - In our current skeleton, all core calculations (Carbohydrate Sensitivity Factor, glycemic spike forecasts, local telemetry tracking, and API adapter parsing) are kept inside **Vanilla ES6 Javascript classes** (`DBService`, `LLMClient`, `AnalyticsEngine`).
   - *What stays exactly the same*: 100% of these logical service classes can be copied and pasted directly into a Next.js directory without changes.
   - *What changes*: You only swap out the **UI Renderers** (moving from manual DOM manipulation like `document.getElementById().innerText = ...` to React's declarative state management like `useState` and JSX markup). This takes a developer roughly 2–3 days for an app of this size.

2. **Transitioning to Mobile Apps (High Feasibility)**:
   - **Progressive Web App (PWA - Easiest & Free)**: We can wrap our static JS application as a PWA by adding a standard `manifest.json` and a service worker. This enables users to "Install" the app on their Android/iOS home screens directly from the browser, opening it full-screen and allowing native camera access for meal pics, with zero developer license fees.
   - **CapacitorJS Wrapper (Medium - High Code Reuse)**: Using Capacitor, you can package the React/JS web code directly into binary Android (`.apk`) and iOS (`.ipa`) files to deploy to Google Play and Apple App Stores. 95% of your code is shared between web and mobile.
   - **React Native (High - Maximum Native Feel)**: If you scale to React Native in the future, the state logic, API interfaces, and Supabase integration remain unchanged. You only replace the HTML tags with native components (e.g. `<div>` becomes `<View>`, `<span>` becomes `<Text>`).

### G. Day 1 Deployment Strategy
To guarantee deployment readiness from day 1:
1. We will establish a repository skeleton with a working, interactive frontend.
2. We will use a mock database service layer that runs in-browser (using LocalStorage) so that the app is fully functional and interactive without requiring immediate database setup.
3. The AI image parser will have a fallback simulator so the frontend can be fully verified even if API keys aren't immediately configured in the deployment environment.


---

## 4. AI Strategy: Edge vs. Cloud vs. Hybrid Analysis

A critical decision for TrackMySugr is whether to use a self-deployed/edge multimodal model (like Gemma 2/4 Vision, Llama 3.2 Vision) or a managed cloud model (like Gemini 3.5 Pro/Flash). Below is a structured comparison based on performance, cost, and user experience.

### A. Model Capabilities & Task Suitability

| Aspect | Self-Deployed / Edge (e.g., Gemma 4 Vision) | Managed Cloud (e.g., Gemini 3.5 Pro / Flash) |
| :--- | :--- | :--- |
| **Parameter Size** | 2B - 11B (typically quantized for edge/server efficiency) | 100B+ (dense/mixture-of-experts cloud size) |
| **Nutritional Knowledge** | **Limited.** Struggles with regional recipes, compound dishes, and obscure ingredients. | **Extensive.** Knows worldwide cuisines, complex recipes, and has access to vast pre-trained data. |
| **Spatial/Volume Estimation** | **Low.** Fails to accurately estimate portion volumes (e.g., distinguishing between 100g and 250g of rice). | **High.** Excellent spatial awareness; uses surrounding objects (plates, forks) as visual scale references. |
| **Latency** | Local: 5–15 seconds (varies by device).<br>Self-Hosted Server: 1–3 seconds. | Cloud: 1–2 seconds (highly optimized for Flash). |

### B. Deployment & Hosting Economics

#### Scenario 1: Self-Deployed on Cloud (e.g., AWS/GCP with vLLM/Ollama)
* **Costs**: High fixed monthly cost. Requires at least one dedicated GPU instance (e.g., AWS `g5.xlarge` with an A10G GPU ~ $1.00/hour or $730/month) to serve requests.
* **Scalability**: Poor elasticity. If traffic spikes, scaling up takes minutes and costs multiply. During idle times, you still pay the full hosting baseline.

#### Scenario 2: Running on Edge (On-Device Mobile/Web AI)
* **User Friction**: Requires downloading a large model file (1.5GB to 4GB) on the user's phone. This is a severe barrier to user acquisition.
* **Hardware Fragmentation**: Works smoothly on high-end NPUs (Apple Silicon, Snapdragon 8 Gen 3) but causes high heat, battery drain, and app crashes on budget or older phones.

#### Scenario 3: Managed Cloud API (Free Tier vs. Paid API)
* **API Key Cost**: While Gemini has a paid tier, Google AI Studio offers a highly generous **Free Tier** for developer keys (supporting models like Gemini 1.5/2.5/3.5 Flash).
* **Trade-off (Data Privacy on Free Tier)**: Under Google's standard AI Studio Free Tier terms, Google may retain and review prompt inputs and responses to train their models. If privacy is an absolute constraint, users need a way to opt-out or we must structure key access differently.

---

### D. Zero-Cost Bootstrap Strategy (User-Provided API Keys)

To keep the application **100% free to run and host** while maintaining access to state-of-the-art vision models:

```mermaid
graph LR
    User[User] -->|1. Obtains Free Key| AIStudio[Google AI Studio]
    AIStudio -->|Returns Key| User
    User -->|2. Enters key in Settings| App[TrackMySugr Client]
    App -->|3. Stores locally| LocalStorage[(LocalStorage)]
    App -->|4. Direct API Call| Gemini[Google Gemini API]
```

1. **User-Provided API Keys**:
   - Instead of the developer hosting a backend and paying for API usage, the app will include a secure **API Key input** in the Settings panel.
   - Users can generate a free API key from Google AI Studio and save it in the app.
   - The key is saved exclusively in the user's browser `localStorage` and is never sent to our servers.
   - Client-side calls are made directly to the Gemini API, meaning developer cost is **exactly $0.00**.
2. **Privacy Opt-In Transparency**:
   - The settings page will clearly explain that using the free-tier Gemini API means Google may process the food image inputs for model training (per Google AI Studio free tier terms).
   - If the user prefers total privacy, they can leave the API key blank and log their meals manually.
3. **Free Hosting**:
   - Since the app is built as a static client-side Single Page Application (SPA), it can be hosted for **free** on platforms like GitHub Pages, Vercel, or Netlify.

---

### E. The Recommended Architecture: The Hybrid Approach

To maximize usability and performance, we recommend a **hybrid approach**:

```mermaid
graph TD
    User([User]) -->|Takes Photo| App[TrackMySugr Edge Client]
    
    subgraph Edge Client (On-Device)
        App -->|Step 1: Check Quality| BlurCheck[Blur & Exposure Filter]
        App -->|Step 2: Nutrition Labels| LocalOCR[Local OCR Engine]
        LocalOCR -->|Instantly extracts| PackagedData[Packaged Food Nutrition]
    end
    
    subgraph Direct Browser Call
        App -->|Step 3: Unstructured Meal Pics| CloudAPI[Gemini API using User Key]
        CloudAPI -->|Analyze plate & volumes| AIParser[AI Nutrition Parser]
    end
    
    PackagedData --> Sync[Local Storage Sync]
    AIParser --> Sync
```

1. **Edge-Side Roles**:
   - **Quality Check**: Run small, local algorithms on the phone to detect blurry images or poor lighting *before* uploading.
   - **Packaged Food OCR**: Run a tiny local OCR script (e.g., Tesseract.js) to parse labels instantly on-device for free.
   - **Offline Logging**: Keep 100% of telemetry data stored locally.
2. **Direct Browser API Call**:
   - Upload meal photos directly to the Gemini API from the client's browser, passing the user-provided API key.

---

## 5. Security, Privacy, & Healthcare Data Compliance Strategy

Because TrackMySugr logs medications, insulin, and blood glucose levels, the app collects data that is classified as **Protected Health Information (PHI)** under HIPAA (US) and **Special Category Personal Data** under GDPR (Europe). A leakage of this data is unacceptable. We propose a multi-layered security and privacy architecture.

### A. Data Minimization & Privacy-Preserving AI
1. **De-identification**: When transmitting meal photos to the cloud (Gemini API), we do not send any user credentials, name, email, or health markers. The payload contains *only* the raw image.
2. **Security of User Keys**: Since the user's API key is stored *only* in their local browser environment (`localStorage`), it never traverses any backend servers controlled by us.
3. **Information Segregation**: The AI model analyzing the food has no access to, and no awareness of, the user's blood glucose logs or insulin doses. It only reports back the food contents.

### B. Local-First Sovereignty (Day 1 Feature)
* **Local Storage Storage**: By default, the day 1 prototype keeps 100% of the health data on the user's local device (using browser LocalStorage/IndexedDB).
* **Self-Custody**: The user has full control over their data: they can export all logs as a CSV/JSON file or purge the local database instantly from the settings pane.

---

## 6. Model-Agnostic Agent Architecture, Robust Rate Limiting, & SLO Monitoring

To address scalability, portability, and operational reliability, we define a modular, model-agnostic agent architecture that protects privacy and tracks service-level objectives (SLOs) locally.

### A. Provider-Agnostic Interface (Bridge Pattern)

The app's agent system will be decoupled from the underlying LLM provider. We define a standard, unified core abstraction:

```javascript
// llmInterface.js
export class LLMProvider {
  async parseMealPhotos(base64Images, userContextPrompt) {
    throw new Error("Method 'parseMealPhotos' must be implemented.");
  }
  async analyzeGlycemicTrends(anonymizedTelemetryLogs) {
    throw new Error("Method 'analyzeGlycemicTrends' must be implemented.");
  }
}
```

This abstract client will have specialized adapters:
* `GeminiFlashProvider` (Default for free/developer tiers).
* `OpenAIProvider` (For users supplying ChatGPT keys).
* `LocalModelProvider` (For future WebNN/Transformers.js edge integrations).
* `MockProvider` (Offline simulation fallback).

#### Transitioning from Single-Agent to Multi-Agent

When the application scales (e.g. adding a "Personalized Health Plan Coordinator"), the `TelemetryAgent` transitions from a single supervisor to a multi-agent orchestrator. **Vercel AI SDK natively supports this architecture** using standard JS patterns:

```mermaid
graph TD
    User([User Request]) -->|Prompt| Orchestrator[Orchestrator Agent: Health Planner]
    
    subgraph Vercel AI SDK Orchestration
        Orchestrator -->|Tool Call: consultNutritionist| NutritionAgent[Sub-Agent: Nutrition Specialist]
        Orchestrator -->|Tool Call: consultEndocrine| ClinicalAgent[Sub-Agent: Glucose Specialist]
        Orchestrator -->|Tool Call: consultCoach| CoachAgent[Sub-Agent: Activity Specialist]
        
        NutritionAgent -->|Return Structured JSON| Orchestrator
        ClinicalAgent -->|Return Structured JSON| Orchestrator
        CoachAgent -->|Return Structured JSON| Orchestrator
    end
    
    Orchestrator -->|Synthesize final plan| Output([Personalized Health Plan])
```

#### How Vercel AI SDK Coordinates This:
1. **Agents as Tools (Delegation)**:
   In Vercel AI SDK, a "tool" is simply an execution function. We define tools whose `execute` properties call separate specialized LLM tasks:
   ```javascript
   const healthPlannerAgent = await generateText({
     model: geminiModel,
     prompt: "Analyze user records and compile a health plan...",
     tools: {
       consultNutritionist: {
         description: "Analyze dietary deficits from meal logs.",
         parameters: z.object({ mealLogs: z.array(z.any()) }),
         execute: async ({ mealLogs }) => nutritionistAgent(mealLogs),
       },
       consultEndocrinologist: {
         description: "Analyze glycemic logs and insulin sensitivity.",
         parameters: z.object({ glucoseLogs: z.array(z.any()) }),
         execute: async ({ glucoseLogs }) => glucoseAgent(glucoseLogs),
       }
     }
   });
   ```
2. **Structured Communication**:
   Each sub-agent uses Vercel AI SDK's `generateObject` utility to output strictly typed JSON (validated via Zod schemas). This ensures the Orchestrator receives reliable, predictable payloads from its sub-agents, avoiding parsing failures.
3. **Serverless Efficiency**:
   Because Vercel AI SDK operates on lightweight, stateless API calls rather than complex state graph instances (like LangGraph/LangChain), the entire multi-agent loop can execute within a single **Supabase Edge Function** with extremely fast cold-start speeds and zero persistent server memory costs.

---

### B. Absolute Privacy Enforcement (No Identifier Sharing)

To ensure no user identification leaks to external APIs, the application implements a strict **Data Sanitation Pipeline**:

```
[Raw User Input] ---> [Sanitizer Middleware] ---> [Anonymized Payload] ---> [LLM Client]
  (Meal Photo,          (Strips Exif GPS/Faces,    (Only Food Shapes,          (Gemini/OpenAI)
   Glucose level,       Strips Name, Email,        Anonymized glucose numbers,
   Insulin dose)        Age & Medical IDs)         Timestamp offset only)
```

* **Image Stripping**: Before visual uploads, client-side canvas buffers strip GPS EXIF metadata.
* **Metadata De-identification**: No email addresses, personal names, account IDs, or specific demographic data is sent to the LLM. Only raw, contextual offsets (e.g., "glucose rose 40mg/dL 1hr post-meal") are shared.

---

### C. Rate Limit Handling (HTTP 429) & Failure Recovery

Free-tier developer keys have strict Rate Limits (e.g., Google AI Studio free tier limits requests per minute (RPM)). We handle this gracefully:
1. **Exponential Backoff with Jitter**: If an API request returns an HTTP `429 (Too Many Requests)` or network timeout, the client auto-retries using:
   $$\text{Delay} = 2^{\text{retry\_count}} \times 1000\text{ms} + \text{Random Jitter}$$
2. **Local Token Bucket Limiter**: The client app maintains a local counter of requests. If the user clicks "AI Scan" while in rate-limit cooldown, the app intercepts the call and warns them: *"AI limits reached. Logging manually as fallback..."*
3. **Graceful UI Fallbacks**: If the API call fails after retries, the app redirects the user to the manual composition page, retaining the uploaded photo locally so they don't lose their data.

---

### D. Agent Framework & Telemetry Stack Strategy

To adhere to our **zero running cost** and **absolute privacy** constraints, the selection of the agent orchestrator and tracking frameworks is tiered:

#### 1. Agent Orchestration Framework
* **Current Phase (Vanilla ES6)**: We implement the coordinator agent directly as a clean JavaScript class. This avoids adding compilation overhead, keeping the POC fully portable and zero-dependency.
* **Scaling Phase (Vercel AI SDK)**: As we expand from a single agent to a multi-agent setup, we will adopt the **Vercel AI SDK** (`ai` package). It is a lightweight, model-agnostic, and stream-first JS framework that has built-in primitives for tool calling, structured generation (`zod` schemas), and OpenTelemetry tracers, outperforming heavier frameworks like LangChain.js.

#### 2. Telemetry, Trace, & Token Tracking
* **Initial Phase (Local-First browser telemetry)**:
  - When the app executes client-side LLM calls, the raw response token count and duration metrics are captured.
  - The telemetry details are stored directly in `localStorage` in a structured log:
    ```json
    {
      "timestamp": "2026-07-03T14:58:39Z",
      "provider": "Gemini-3.5-Flash",
      "action": "parseMealPhotos",
      "latencyMs": 1420,
      "inputTokens": 280,
      "outputTokens": 112,
      "status": "success"
    }
    ```
  - This preserves total user privacy (metrics never leave their device) and costs $0.00 to host.
* **Database Phase (Supabase Edge Function Analytics)**:
  - When we transition to Supabase, client calls will route through a secure Supabase Edge Function which proxies the request to Gemini.
  - This function logs token usage, latencies, and status codes directly to a PostgreSQL table (`telemetry_logs`). We can then run rich analytical SQL dashboards to monitor overall app availability and performance.
* **Production Phase (Langfuse Integration)**:
  - Once deployed at scale, we can hook up **Langfuse** (which has a generous free tier for 50k traces/month). Since Vercel AI SDK supports OpenTelemetry, we can pipe our Supabase Edge Function calls directly to Langfuse to trace multi-agent execution steps, latency bottlenecks, and real cost equivalents.

---

### E. Spec-Driven & Portable Development Pipeline

To guarantee the project is 100% portable (meaning you can copy the workspace folder to any other system, spin it up, and instantly understand the current state, constraints, and tasks without relying on machine-specific history), we establish a **Spec-Driven Development Pipeline**:

1. **Workspace-Resident Specifications (`specs/` directory)**:
   - All tasks, rules, and structures are defined in [requirements_master.md](file:///c:/work/personal/agenticAI/multi-agent/TrackMySugr/specs/requirements_master.md).
   - Every major task or feature block is initialized with its own dedicated specification file inside `specs/` (e.g., `specs/01_skeleton_setup.md`).
2. **Review Policy**:
   - The user reviews changes *only* at a **functionality level**, never verbose line-by-line file diffs. The agent must summarize any complex modifications.
3. **Double-Sided Hierarchy Mapping**:
   - **Business Side**: Epic $\rightarrow$ User Story $\rightarrow$ Task.
   - **Technical Side**: Module $\rightarrow$ Feature $\rightarrow$ Functionality.
   - Any high-level Technical Decision (TD) changes automatically cascade to update lower-level features and functionalities.
4. **Hallucination Mitigation**:
   - The master requirement constraints and decoupled interfaces serve as system rules, ensuring coding agents write structurally compliant code without scope creep.

---

## 7. Updated Discussion & Feedback Questions

Please review the following questions to help shape our next steps:

1. **User-Provided API Key Approach**:
   - Are you comfortable with the **User-Provided API Key** method for the free deployment? It guarantees zero costs for you but requires users to paste an API key to enable visual meal logging.
2. **LLM Provider Agnostic Setup**:
   - Does this abstraction layer (allowing future integrations of OpenAI/Local models easily) match your architectural goals?
3. **SLO Target Approval**:
   - Do you agree with the initial SLO targets (Availability >95%, p95 Latency <4.0s)?
4. **Spec-Driven Framework**:
   - Does the suggested structure of storing all task specifications inside `specs/` inside your project workspace align with your portability needs?
5. **Tech Stack & Implementation Plan**:
   - Shall we proceed with building the core frontend skeleton in React + Vite SPA using vanilla CSS, following the approved [implementation plan](file:///C:/Users/Balaji1S/.gemini/antigravity/brain/3b8380da-ce96-4a0c-a491-d769aecf017b/implementation_plan.md)?


