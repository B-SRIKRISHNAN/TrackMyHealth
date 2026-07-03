# Task 02 Specification: Landing & Login Page Integration

This specification details the design and implementation of a premium landing page and secure route gate (authentication check) for TrackMySugr.

---

## 1. Requirements Tracing & Scope

This specification satisfies the following requirements from the master registry:
- **Feature 03: Landing and Authentication Page (Story: Landing & Authentication Screen)**
  - *Functionality 04.03.01*: Render a premium landing page explaining app value propositions (AI nutrition estimation, craving calculator, trend reports) for unauthenticated users.
  - *Functionality 04.03.02*: Display a visually striking login/signup panel with a Google SSO button and magic-link fallback.
  - *Functionality 04.03.03*: Enforce authentication checks, blocking access to all tracker views and redirecting anonymous users to the landing/login view.

---

## 2. UI Layout & Design Concept

When a user is unauthenticated, the main dashboard and tracking sidebar navigation are **hidden**. Instead, they are presented with a full-screen landing view consisting of two sections:

1. **Left Hero Section (Value Propositions)**:
   - Modern typography: Google Font "Outfit".
   - Vibrant background: Dark theme with glassmorphic cards and radial glowing shapes.
   - Interactive widgets displaying value cards:
     - **AI Nutrient Scanner**: Captions with photo scanning illustrations.
     - **Metabolic Analytics**: Visual representation of blood sugar target lines.
     - **Portion Advisor**: Visual teaser for craving estimation calculations.
2. **Right Auth Panel (Authentication Interface)**:
   - High-end glass card styling matching the dark theme.
   - Logo and introductory description.
   - **Google SSO Button**: A large premium button containing the Google logo.
   - **Magic Link Fallback Form**: Text inputs for email address and password/verification code with a login submit trigger.
   - Security disclaimer: "Your data is stored locally in your browser and synced securely with Supabase PostgreSQL. We never share user identifiers with LLM models."

When the user successfully authenticates (e.g. clicks Login), the Landing/Login layout smoothly transitions (fades out) and the main sidebar navigation and active dashboard view fade in.

---

## 3. Logical Implementation (app.js & index.html)

### A. DOM Restructure
- Insert a new `<div id="auth-landing-view">` block in `index.html` at the top level of the body.
- When `auth-landing-view` is active, the `.app-container` (which holds the sidebar and main dashboards) is styled with `display: none` or hidden state.
- Update `index.html` to add the email magic link form inputs (`auth-email`, `auth-password`) and submit button (`btn-magic-login`).

### B. Routing & Route Guarding
- Update `ViewController` to check authentication status before rendering:
  ```javascript
  checkAuth() {
    return this.currentUser !== null;
  }
  ```
- Modify the init and render logic inside `ViewController`:
  - If `checkAuth()` returns `false`:
    - Display the `#auth-landing-view`.
    - Hide the main `.app-container`.
    - Prevent the user from navigating to other views (Dashboard, Log Meal, etc.).
  - If `checkAuth()` returns `true`:
    - Hide the `#auth-landing-view`.
    - Display the `.app-container`.
    - Load the last active view (default: `dashboard`).

### C. Authentication Handlers
- Update the **Google SSO** and **Magic Link** click handlers to update `this.currentUser`, trigger a success toast, and invoke `renderAll()`.
- Update the **Logout Icon** click handler to set `this.currentUser = null`, purge temporary UI states, trigger a warning toast, and invoke `renderAll()` to redirect back to the landing screen.

---

## 4. Verification & Manual Testing Plan

The following manual test cases must pass to certify the build:

1. **Unauthenticated Redirect Check**:
   - Clear `localStorage` and load the page.
   - **Expected**: The app displays *only* the premium landing page. The tracker dashboard, sidebar, and chart container are completely invisible.
2. **SSO Authentication Flow**:
   - Click "Login with Google" or submit the email magic link form.
   - **Expected**: A success toast appears. The landing page disappears, and the main sidebar and Dashboard view fade in, displaying the loaded mock data.
3. **Logout Flow**:
   - Click the logout icon next to the profile avatar in the sidebar.
   - **Expected**: A warning toast appears. The main layout instantly hides, and the user is redirected to the Landing Page.
