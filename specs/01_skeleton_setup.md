# Task Specification: Task 01 - TrackMySugr Skeleton SPA Setup

This specification defines the functional, structural, and visual requirements for building the initial Single-Page Application (SPA) skeleton of the **TrackMySugr** application. This task initiates the project skeleton, mapping specific functionalities from the master requirement registry.

---

## 1. Context & Objective
Set up a clean, high-fidelity, responsive static SPA (HTML5, CSS3, ES6+ JS) containing core tracking modules, custom SVG visualizations, a local database service layer, mock authentication, a craving portion calculator, and an agent performance telemetry logger. 

---

## 2. Hierarchy Scope Mapping

This task (Task 01) implements and wraps the following items from [requirements_master.md](file:///c:/work/personal/agenticAI/multi-agent/TrackMySugr/specs/requirements_master.md):

* **Module 01: Core Telemetry Tracker**
  - *Feature 01 (Glucose Logging)*: **Functionality 01.01.01** (Context tagged forms) & **Functionality 01.01.02** (Save to local client store).
  - *Feature 02 (Meds Logging)*: **Functionality 01.02.01** (Meds & Insulin inputs) & **Functionality 01.02.02** (Save to local client store).
  - *Feature 03 (Steps Logging)*: **Functionality 01.03.01** (Simple step count logger) & **Functionality 01.03.02** (Save to local client store).
* **Module 02: AI Nutrition Analysis** (Mock implementations)
  - *Feature 01 (Meal Uploader)*: **Functionality 02.01.01** (Upload mock component UI) & **Functionality 02.01.02** (Preprocessing stub).
  - *Feature 02 (AI Client)*: **Functionality 02.02.01** (Model agnostic interface stub) & **Functionality 02.02.02** (Mock parsing to JSON).
* **Module 03: Correlation & Analytics Dashboard**
  - *Feature 01 (Glucose Visuals)*: **Functionality 03.01.01** (SVG Line Chart rendering) & **Functionality 03.01.02** (SVG Guide Zones).
  - *Feature 02 (Predictive Craving Helper)*:
    - **Functionality 03.02.01**: Calculate rolling Carbohydrate Sensitivity Factor (CSF) based on logs.
    - **Functionality 03.02.02**: Calculate active Insulin-on-Board (IOB) using a 4-hour exponential decay curve (rapid insulin half-life model) and active oral medication window (e.g. 6 hours for Metformin/Glycomet).
    - **Functionality 03.02.03**: Portions calculations (grams allowed) accounting for glucose targets, IOB, active oral meds, steps, and GI indexing.
    - **Functionality 03.02.04**: Warn users with high-visibility UI alerts if calculations predict hypoglycemia (insulin stacking) or hyperglycemia (excess carbs).
* **Module 04: Authentication & Sync Engine** (Mock UI)
  - *Feature 01 (SSO)*: **Functionality 04.01.01** (Mock Google OAuth SSO button interface).
* **Module 05: Reports & Notifications**
  - *Feature 01 (Summary Report)*: **Functionality 05.01.01** (Single paragraph text summary compiler).
  - *Feature 02 (Email Stub)*: **Functionality 05.02.01** (Mock emailing client-side trigger log).

---

## 3. Technical Architectures & Interfaces

### A. Data Schemas (LocalStorage)
JSON arrays stored under local storage keys: `sugarReadings`, `medsReadings`, `stepReadings`, `mealReadings`, `benchmarks`.

### B. JavaScript Core Modules

#### 1. Data Store Wrapper (`DBService`)
- `async getItems(storeName): Promise<any[]>`
- `async saveItem(storeName, item): Promise<void>`
- `async deleteItem(storeName, itemId): Promise<void>`
- `async loadBenchmarks(): Promise<object>`
- `async saveBenchmarks(benchmarks): Promise<void>`

#### 2. Model-Agnostic LLM Interface (`LLMClient`)
- `async analyzeMealPhotos(images: string[], provider: string): Promise<MealAnalysisResult>`
  - Delay: 2000ms delay.
  - Failures: 10% chance of throwing a simulated `429 Rate Limit Exceeded` to test backoff retries.

#### 3. Glycemic Prediction Engine (`PredictionEngine`)
- `calculateCSF(pastReadings, pastMeals): number`
  - Average glucose rise per gram of carbs: $\text{CSF} = \Delta \text{Glucose} / \text{Carbs}$. Fallback: $2.0 \text{ mg/dL per gram}$.
- `calculateActiveIOB(medsLogs): number`
  - Decay formula: $\text{IOB} = \text{dose} \times e^{-k \cdot t}$, where $k = \ln(2)/t_{1/2}$, and $t_{1/2} = 60\text{ minutes}$ (Rapid-acting insulin half-life). Sum all active rapid doses in the last 4 hours.
- `calculateActiveOralMeds(medsLogs): boolean`
  - Returns true if Metformin/Glycomet was logged within the last 6 hours.
- `calculateSafePortion(currentGlucose, targetGlucose, carbsPer100g, foodGI, activeIOB, activeMeds, stepCount): number`
  - Allowable rise: $\Delta G_{\text{allowable}} = (\text{targetGlucose} - \text{currentGlucose}) + (\text{activeIOB} \times \text{InsulinSensitivity}) - \text{MedsAdjustment}$.
  - Portion calculation output in grams: $\text{Portion} = (C_{\text{max}} / \text{carbsPer100g}) \times 100$.

#### 4. SLO Telemetry Monitor (`TelemetryLogger`)
- `logMetrics(latency, provider, status): void`
  - Targets: Availability >95%, Latency p95 < 4.0s.

---

## 4. UI/UX Wireframe & Component Details

### A. Color Palette (Dark Theme Tokens)
```css
:root {
  --bg-dark: #0f172a;        /* Deep slate background */
  --bg-card: #1e293b;        /* Dark slate card body */
  --primary: #6366f1;        /* Indigo accent */
  --primary-hover: #4f46e5;  /* Darker indigo */
  --text-light: #f8fafc;     /* Clean off-white text */
  --text-muted: #94a3b8;     /* Muted gray for subtitles */
  --green-target: #10b981;   /* Safe target indicator */
  --red-hypo: #ef4444;       /* Danger low/high indicator */
  --orange-hyper: #f59e0b;   /* Warning warning range */
  --border-slate: #334155;   /* Thin card borders */
  --glass: rgba(30, 41, 59, 0.7);
}
```

### B. Layout Views
1. **Sidebar Navigation**: Left sidebar containing navigation items and a **Google SSO Simulation Login Button**.
2. **Dashboard Tab**: Displays Metric Cards (Calories, Carbs, Active IOB, steps) and **Glucose Trend Line Chart** (inline dynamic SVG chart showing guides for green/normal, red/hypo, orange/hyper).
3. **Log Meal Tab**: Photo selector and mock AI parsing list.
4. **Log Readings Tab**: Form panels for sugar levels, medication logs, and step counts.
5. **Craving Helper Tab**: Input fields for craving name, current sugar, target, and step count. Output display showing safe grams, predicted spike, and high-visibility warnings.
6. **Settings Tab**: Benchmark templates (Type 2, Gestational, low-carb) and Local SLO Telemetry table.

---

## 5. Verification & Validation Metrics
1. **Authentication**: Clicking "Log in with Google" displays user profile metadata.
2. **Database Persistence**: Refreshing the page retains all logged data.
3. **Predictive Calculation & Warnings**: Test inputting a chocolate craving with high active IOB and verify a warning of "Hypoglycemia Risk" is displayed, adjusting recommended portion sizes downwards.
4. **Telemetry Logging**: Telemetry dashboard tracks success rates and latencies relative to our SLOs.
