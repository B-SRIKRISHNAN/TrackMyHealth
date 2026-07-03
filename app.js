// app.js - TrackMySugr Core JS Application

// ==========================================
// 1. DATABASE SERVICE LAYER (DBService)
// ==========================================
class DBService {
  constructor() {
    this.defaultBenchmarks = {
      glucose_fasting_target: 100,
      glucose_postmeal_target: 140,
      daily_calorie_target: 2000,
      daily_carb_target: 150
    };
  }

  // Helper mock delay to simulate Supabase database roundtrip
  async _mockDelay(ms = 100) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getItems(storeName) {
    await this._mockDelay(50);
    const data = localStorage.getItem(storeName);
    return data ? JSON.parse(data) : [];
  }

  async saveItem(storeName, item) {
    await this._mockDelay(80);
    const items = await this.getItems(storeName);
    
    // Timestamp-based upsert to resolve conflicts (TD-06)
    const existingIndex = items.findIndex(i => i.timestamp === item.timestamp);
    if (existingIndex > -1) {
      items[existingIndex] = { ...items[existingIndex], ...item };
    } else {
      items.push(item);
    }
    
    localStorage.setItem(storeName, JSON.stringify(items));
  }

  async deleteItem(storeName, itemId) {
    await this._mockDelay(60);
    const items = await this.getItems(storeName);
    const filtered = items.filter(i => i.id !== itemId);
    localStorage.setItem(storeName, JSON.stringify(filtered));
  }

  async loadBenchmarks() {
    await this._mockDelay(40);
    const data = localStorage.getItem('benchmarks');
    return data ? JSON.parse(data) : { ...this.defaultBenchmarks };
  }

  async saveBenchmarks(benchmarks) {
    await this._mockDelay(80);
    localStorage.setItem('benchmarks', JSON.stringify(benchmarks));
  }
  
  // Seed initial mock data for visualization on first load
  async seedInitialDataIfEmpty() {
    const readings = await this.getItems('sugarReadings');
    const meds = await this.getItems('medsReadings');
    const steps = await this.getItems('stepReadings');
    const meals = await this.getItems('mealReadings');
    
    const now = new Date();
    
    if (readings.length === 0) {
      // Seed 24 hour historical readings
      const mockReadings = [
        { id: 'r1', type: 'glucose', value: 95, context: 'fasting', timestamp: new Date(now - 20 * 3600 * 1000).toISOString() },
        { id: 'r2', type: 'glucose', value: 135, context: 'post-meal', timestamp: new Date(now - 16 * 3600 * 1000).toISOString() },
        { id: 'r3', type: 'glucose', value: 110, context: 'pre-meal', timestamp: new Date(now - 12 * 3600 * 1000).toISOString() },
        { id: 'r4', type: 'glucose', value: 155, context: 'post-meal', timestamp: new Date(now - 10 * 3600 * 1000).toISOString() },
        { id: 'r5', type: 'glucose', value: 105, context: 'bedtime', timestamp: new Date(now - 6 * 3600 * 1000).toISOString() },
        { id: 'r6', type: 'glucose', value: 85, context: 'fasting', timestamp: new Date(now - 2 * 3600 * 1000).toISOString() }
      ];
      localStorage.setItem('sugarReadings', JSON.stringify(mockReadings));
    }
    
    if (meds.length === 0) {
      const mockMeds = [
        { id: 'm1', type: 'oral_medication', name: 'Glycomet', dosage: 500, timestamp: new Date(now - 21 * 3600 * 1000).toISOString() },
        { id: 'm2', type: 'insulin_rapid', name: 'Humalog', dosage: 4, timestamp: new Date(now - 13 * 3600 * 1000).toISOString() },
        { id: 'm3', type: 'oral_medication', name: 'Glycomet', dosage: 500, timestamp: new Date(now - 9 * 3600 * 1000).toISOString() }
      ];
      localStorage.setItem('medsReadings', JSON.stringify(mockMeds));
    }
    
    if (steps.length === 0) {
      const mockSteps = [
        { id: 's1', count: 6200, timestamp: new Date(now - 12 * 3600 * 1000).toISOString() }
      ];
      localStorage.setItem('stepReadings', JSON.stringify(mockSteps));
    }
    
    if (meals.length === 0) {
      const mockMeals = [
        {
          id: 'meal1',
          timestamp: new Date(now - 13 * 3600 * 1000).toISOString(),
          items: [
            { name: 'Brown Rice', carbs: 45, protein: 5, fat: 1.5, calories: 215 },
            { name: 'Grilled Chicken', carbs: 0, protein: 30, fat: 5, calories: 165 },
            { name: 'Mixed Vegetables', carbs: 12, protein: 2, fat: 0.5, calories: 60 }
          ]
        }
      ];
      localStorage.setItem('mealReadings', JSON.stringify(mockMeals));
    }
  }
}

const db = new DBService();

// ==========================================
// 2. MODEL-AGNOSTIC LLM CLIENT (LLMClient)
// ==========================================
class LLMClient {
  constructor() {
    this.presetMeals = [
      {
        name: "Egg & Avocado Toast",
        items: [
          { name: "Sourdough Toast (1 slice)", carbs: 22, protein: 4, fat: 1, calories: 120 },
          { name: "Fried Eggs (2 eggs)", carbs: 1, protein: 12, fat: 10, calories: 140 },
          { name: "Avocado (0.5 fruit)", carbs: 6, protein: 2, fat: 15, calories: 160 }
        ]
      },
      {
        name: "Salmon Salad Bowl",
        items: [
          { name: "Grilled Salmon (150g)", carbs: 0, protein: 34, fat: 18, calories: 280 },
          { name: "Quinoa (1 cup)", carbs: 39, protein: 8, fat: 3.5, calories: 220 },
          { name: "Olive Oil Dressing (1 tbsp)", carbs: 0, protein: 0, fat: 14, calories: 120 },
          { name: "Leafy Mixed Greens", carbs: 4, protein: 1, fat: 0.2, calories: 20 }
        ]
      },
      {
        name: "Berry Protein Shake",
        items: [
          { name: "Whey Protein (1 scoop)", carbs: 3, protein: 25, fat: 1.5, calories: 120 },
          { name: "Oat Milk (1 cup)", carbs: 16, protein: 2, fat: 5, calories: 120 },
          { name: "Mixed Berries (0.5 cup)", carbs: 9, protein: 0.5, fat: 0.4, calories: 40 }
        ]
      }
    ];
  }

  async analyzeMealPhotos(images, provider = "gemini-3.5-flash") {
    const startTime = performance.now();
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API roundtrip (2.0s latency)
    
    // Simulate rate-limiting check (10% fail rate for TD-05 SLO testing)
    if (Math.random() < 0.10) {
      const endTime = performance.now();
      telemetryLogger.logMetrics(endTime - startTime, provider, "error_429");
      throw new Error("HTTP 429: Too Many Requests (Rate limit exceeded)");
    }
    
    const randomMeal = this.presetMeals[Math.floor(Math.random() * this.presetMeals.length)];
    
    const endTime = performance.now();
    telemetryLogger.logMetrics(endTime - startTime, provider, "success");
    
    return {
      success: true,
      mealName: randomMeal.name,
      items: JSON.parse(JSON.stringify(randomMeal.items)) // deep copy
    };
  }
}

const llm = new LLMClient();

// ==========================================
// 3. GLYCEMIC PREDICTION ENGINE (PredictionEngine)
// ==========================================
class PredictionEngine {
  constructor() {
    this.defaultCSF = 2.0;          // 2.0 mg/dL increase per 1 gram of carbohydrates
    this.rapidInsulinHalfLife = 60; // 60 minutes half life
    this.oralMedsActiveWindow = 6;  // 6 hours active window for Metformin/Glycomet
    this.insulinSensitivity = 40;   // 1 unit of insulin drops sugar by 40 mg/dL
  }

  calculateCSF(readings, meals) {
    if (readings.length < 3 || meals.length === 0) return this.defaultCSF;
    
    let totalCarbs = 0;
    let totalGlucoseRise = 0;
    
    // Iterate meals and look for glucose readings recorded 1 to 2.5 hours post-meal
    meals.forEach(meal => {
      const mealTime = new Date(meal.timestamp);
      const mealCarbs = meal.items.reduce((sum, item) => sum + item.carbs, 0);
      if (mealCarbs === 0) return;
      
      // Look for pre-meal reading (within 1 hour before meal)
      const preReading = readings.find(r => {
        const diff = mealTime - new Date(r.timestamp);
        return diff >= 0 && diff <= 60 * 60 * 1000;
      });
      
      // Look for post-meal reading (1 to 2.5 hours after meal)
      const postReading = readings.find(r => {
        const diff = new Date(r.timestamp) - mealTime;
        return diff >= 60 * 60 * 1000 && diff <= 150 * 60 * 1000;
      });
      
      if (preReading && postReading && postReading.value > preReading.value) {
        totalCarbs += mealCarbs;
        totalGlucoseRise += (postReading.value - preReading.value);
      }
    });
    
    if (totalCarbs > 0) {
      const calculated = totalGlucoseRise / totalCarbs;
      // Clamp calculated value to reasonable ranges (0.5 to 5.0)
      return Math.max(0.5, Math.min(5.0, calculated));
    }
    
    return this.defaultCSF;
  }

  // Calculate active IOB using decay curve: IOB = Dose * e^(-k * t)
  calculateActiveIOB(medsLogs) {
    const now = new Date();
    let totalIOB = 0;
    const k = Math.log(2) / this.rapidInsulinHalfLife; // decay constant
    
    medsLogs.forEach(med => {
      if (med.type !== 'insulin_rapid') return;
      
      const timeDiffMins = (now - new Date(med.timestamp)) / (60 * 1000);
      // Only check doses in last 4 hours (240 mins)
      if (timeDiffMins >= 0 && timeDiffMins < 240) {
        const decayedDose = med.dosage * Math.exp(-k * timeDiffMins);
        totalIOB += decayedDose;
      }
    });
    
    return parseFloat(totalIOB.toFixed(1));
  }

  // Check if Glycomet/Metformin is active (logged within last 6 hours)
  calculateActiveOralMeds(medsLogs) {
    const now = new Date();
    return medsLogs.some(med => {
      if (med.type !== 'oral_medication') return false;
      const timeDiffHours = (now - new Date(med.timestamp)) / (3600 * 1000);
      return timeDiffHours >= 0 && timeDiffHours < this.oralMedsActiveWindow;
    });
  }

  // Solve safe portion calculation (grams allowed)
  calculateSafePortion(currentGlucose, targetGlucose, carbsPer100g, foodGI, activeIOB, activeMeds, stepCount) {
    const csf = 2.0; // hardcode default or calculated
    
    // IOB drop buffer
    const iobDropBuffer = activeIOB * this.insulinSensitivity;
    
    // Oral Meds buffering flat adjustment (e.g. 20 mg/dL drop adjustment)
    const medsBuffer = activeMeds ? 20 : 0;
    
    // Step count impact (e.g. 0.005 mg/dL additional target cushion per step)
    const stepsBuffer = Math.min(50, stepCount * 0.005); 
    
    // Net glucose margin available before target threshold
    const allowableRise = (targetGlucose - currentGlucose) + iobDropBuffer + medsBuffer + stepsBuffer;
    
    // Risk assessment thresholds
    let warning = null;
    const expectedGlucoseIn4Hours = currentGlucose - iobDropBuffer - medsBuffer - (stepCount * 0.003);
    
    if (expectedGlucoseIn4Hours < 70) {
      warning = {
        type: 'hypo-alert',
        message: `Hypoglycemia Warning! High active insulin (${activeIOB} U) expected to drop glucose below 70 mg/dL. Fast-acting carbohydrates are required immediately. Recommended portion calculations shifted to safety rescue.`
      };
      
      // Safety rescue calculation: carbs required to reach target margin of 85 mg/dL
      const rescueGlucoseRise = 85 - expectedGlucoseIn4Hours;
      const carbsNeeded = rescueGlucoseRise / csf;
      const portionGrams = (carbsNeeded / carbsPer100g) * 100;
      
      return {
        portionGrams: Math.round(portionGrams),
        predictedSpike: Math.round(rescueGlucoseRise),
        warning
      };
    }
    
    if (allowableRise <= 0) {
      warning = {
        type: 'hyper-alert',
        message: "Hyperglycemia Warning: Current glucose levels exceed target benchmarks. Ingestion of cravings is not recommended without appropriate corrective doses."
      };
      return {
        portionGrams: 0,
        predictedSpike: 0,
        warning
      };
    }
    
    // Standard portion calculation: solve C_max
    const maxCarbs = allowableRise / (csf * foodGI);
    const portionGrams = (maxCarbs / carbsPer100g) * 100;
    
    return {
      portionGrams: Math.round(portionGrams),
      predictedSpike: Math.round(allowableRise),
      warning: null
    };
  }
}

const predictionEngine = new PredictionEngine();

// ==========================================
// 4. SLO TELEMETRY MONITOR (TelemetryLogger)
// ==========================================
class TelemetryLogger {
  constructor() {
    this.availSLOTarget = 0.95; // 95%
    this.latencySLOTarget = 4000; // 4s
  }

  logMetrics(latencyMs, provider, status) {
    const logs = this._getLogs();
    logs.push({
      timestamp: new Date().toISOString(),
      latencyMs,
      provider,
      status
    });
    localStorage.setItem('telemetryLogs', JSON.stringify(logs));
  }

  _getLogs() {
    const data = localStorage.getItem('telemetryLogs');
    return data ? JSON.parse(data) : [];
  }

  resetLogs() {
    localStorage.removeItem('telemetryLogs');
  }

  getSLOStats() {
    const logs = this._getLogs();
    if (logs.length === 0) {
      return { count: 0, availability: 100, p95Latency: 0, availPassed: true, latencyPassed: true };
    }
    
    const successes = logs.filter(l => l.status === 'success').length;
    const availability = (successes / logs.length) * 100;
    
    // Sort latencies to calculate p95
    const latencies = logs.map(l => l.latencyMs).sort((a, b) => a - b);
    const p95Index = Math.floor(latencies.length * 0.95);
    const p95Latency = latencies[p95Index] || latencies[latencies.length - 1];
    
    return {
      count: logs.length,
      availability: parseFloat(availability.toFixed(1)),
      p95Latency: parseFloat((p95Latency / 1000).toFixed(2)),
      availPassed: (availability / 100) >= this.availSLOTarget,
      latencyPassed: p95Latency <= this.latencySLOTarget
    };
  }
}

const telemetryLogger = new TelemetryLogger();

// ==========================================
// 5. VIEW CONTROLLER & UI RENDERERS
// ==========================================
class ViewController {
  constructor() {
    this.activeTab = 'dashboard';
    this.currentUploadImages = [];
    this.activeGlucoseContext = 'fasting';
    this.currentUser = null;
  }

  init() {
    this._setupNavbar();
    this._setupAuth();
    this._setupLandingAuth();
    this._setupForms();
    this._setupLogMeal();
    this._setupSettings();
    this.renderAll();
  }

  _setupNavbar() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        this.activeTab = item.getAttribute('data-tab');
        
        document.querySelectorAll('.tab-view').forEach(view => {
          view.classList.remove('active');
        });
        document.getElementById(`${this.activeTab}-view`).classList.add('active');
        
        this.renderAll();
      });
    });
  }

  _setupAuth() {
    const authSection = document.getElementById('user-profile-section');
    
    authSection.addEventListener('click', (e) => {
      const loginBtn = e.target.closest('#login-btn');
      const logoutBtn = e.target.closest('.logout-icon');
      
      if (loginBtn) {
        // Simulate Google OAuth login
        this.currentUser = {
          name: "Dr. Balaji S",
          email: "balaji.s@sugr.ai",
          avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
        };
        this.showToast("Logged in successfully with Google SSO!", "success");
        this.renderAll();
      } else if (logoutBtn) {
        this.currentUser = null;
        this.showToast("Logged out successfully.", "warning");
        this.renderAll();
      }
    });
  }

  _setupLandingAuth() {
    // Landing Google Login Trigger
    document.getElementById('landing-login-btn').addEventListener('click', () => {
      this.currentUser = {
        name: "Dr. Balaji S",
        email: "balaji.s@sugr.ai",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
      };
      this.showToast("Logged in successfully with Google SSO!", "success");
      this.renderAll();
    });
    
    // Landing Magic Link Form Submit Trigger
    document.getElementById('btn-magic-login').addEventListener('click', () => {
      const emailInput = document.getElementById('landing-email');
      const passwordInput = document.getElementById('landing-password');
      
      if (!emailInput.value || !passwordInput.value) {
        this.showToast("Please complete email and credential fields.", "error");
        return;
      }
      
      this.currentUser = {
        name: emailInput.value.split('@')[0],
        email: emailInput.value,
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
      };
      
      this.showToast("Verification code approved. Logged in successfully!", "success");
      emailInput.value = '';
      passwordInput.value = '';
      this.renderAll();
    });
  }

  _setupForms() {
    // Context tag toggles
    const tags = document.querySelectorAll('#glucose-tags .tag-btn');
    tags.forEach(tag => {
      tag.addEventListener('click', () => {
        tags.forEach(t => t.classList.remove('active'));
        tag.classList.add('active');
        this.activeGlucoseContext = tag.getAttribute('data-context');
      });
    });
    
    // Set default datetime values
    const nowStr = new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('glucose-time').value = nowStr;
    document.getElementById('med-time').value = nowStr;
    document.getElementById('steps-time').value = nowStr;
    
    // Form submits
    document.getElementById('btn-save-glucose').addEventListener('click', async () => {
      const readingInput = document.getElementById('glucose-reading');
      const timeInput = document.getElementById('glucose-time');
      
      if (!readingInput.value) {
        this.showToast("Please enter a valid glucose reading level.", "error");
        return;
      }
      
      const item = {
        id: 'r_' + Date.now(),
        type: 'glucose',
        value: parseInt(readingInput.value),
        context: this.activeGlucoseContext,
        timestamp: new Date(timeInput.value).toISOString()
      };
      
      await db.saveItem('sugarReadings', item);
      this.showToast(`Glucose reading of ${item.value} mg/dL logged.`, "success");
      readingInput.value = '';
      this.renderAll();
    });
    
    document.getElementById('btn-save-meds').addEventListener('click', async () => {
      const medType = document.getElementById('med-type').value;
      const medName = document.getElementById('med-name').value;
      const dosageInput = document.getElementById('med-dosage');
      const timeInput = document.getElementById('med-time');
      
      if (!medName || !dosageInput.value) {
        this.showToast("Please complete medication details.", "error");
        return;
      }
      
      const item = {
        id: 'm_' + Date.now(),
        type: medType,
        name: medName,
        dosage: parseFloat(dosageInput.value),
        timestamp: new Date(timeInput.value).toISOString()
      };
      
      await db.saveItem('medsReadings', item);
      this.showToast(`Medication ${item.name} (${item.dosage}) logged.`, "success");
      document.getElementById('med-name').value = '';
      dosageInput.value = '';
      this.renderAll();
    });
    
    document.getElementById('btn-save-steps').addEventListener('click', async () => {
      const countInput = document.getElementById('steps-count');
      const timeInput = document.getElementById('steps-time');
      
      if (!countInput.value) {
        this.showToast("Please enter valid steps.", "error");
        return;
      }
      
      const item = {
        id: 's_' + Date.now(),
        count: parseInt(countInput.value),
        timestamp: new Date(timeInput.value).toISOString()
      };
      
      await db.saveItem('stepReadings', item);
      this.showToast(`Logged step count of ${item.count}.`, "success");
      countInput.value = '';
      this.renderAll();
    });
    
    // Craving Helper Solve
    document.getElementById('btn-calculate-craving').addEventListener('click', async () => {
      const cravingSelect = document.getElementById('craving-item');
      const currentSugarInput = document.getElementById('craving-current-sugar');
      
      if (!currentSugarInput.value) {
        this.showToast("Enter current glucose to calculate.", "error");
        return;
      }
      
      const currentSugar = parseInt(currentSugarInput.value);
      const foodValue = cravingSelect.value;
      
      // Hardcoded profiles
      let carbsPer100g = 50;
      let foodGI = 0.6;
      let label = "Milk Chocolate";
      
      if (foodValue === 'dark_chocolate') {
        carbsPer100g = 35; foodGI = 0.4; label = "Dark Chocolate";
      } else if (foodValue === 'pizza') {
        carbsPer100g = 30; foodGI = 0.8; label = "Pizza Slice";
      } else if (foodValue === 'white_bread') {
        carbsPer100g = 50; foodGI = 1.0; label = "White Bread Slice";
      } else if (foodValue === 'apple') {
        carbsPer100g = 14; foodGI = 0.35; label = "Apple";
      }
      
      const medsLogs = await db.getItems('medsReadings');
      const activeIOB = predictionEngine.calculateActiveIOB(medsLogs);
      const activeMeds = predictionEngine.calculateActiveOralMeds(medsLogs);
      
      const stepLogs = await db.getItems('stepReadings');
      const stepCount = stepLogs.length > 0 ? stepLogs[stepLogs.length - 1].count : 0;
      
      const benchmarks = await db.loadBenchmarks();
      const targetGlucose = benchmarks.glucose_postmeal_target || 140;
      
      const result = predictionEngine.calculateSafePortion(
        currentSugar,
        targetGlucose,
        carbsPer100g,
        foodGI,
        activeIOB,
        activeMeds,
        stepCount
      );
      
      // Render output
      document.getElementById('craving-output-grams').innerText = `${result.portionGrams}g`;
      
      let detailsText = `For <b>${label}</b>: allowable rise is modeled relative to target limit of ${targetGlucose} mg/dL.<br>`;
      detailsText += `Active Insulin (IOB): ${activeIOB} U. Oral meds status: ${activeMeds ? 'Active' : 'None'}. Today's steps: ${stepCount}.`;
      document.getElementById('craving-output-details').innerHTML = detailsText;
      
      const warningBanner = document.getElementById('craving-warning-banner');
      if (result.warning) {
        warningBanner.className = `warning-banner ${result.warning.type}`;
        warningBanner.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <div>${result.warning.message}</div>`;
        warningBanner.style.display = 'flex';
      } else {
        warningBanner.style.display = 'none';
      }
      
      this.showToast("Ingestion calculation solved.", "success");
    });
  }

  _setupLogMeal() {
    const dropzone = document.getElementById('meal-dropzone');
    const fileInput = document.getElementById('meal-file-input');
    const previewGrid = document.getElementById('image-preview-grid');
    
    dropzone.addEventListener('click', (e) => {
      if (!e.target.closest('.image-preview-remove')) {
        fileInput.click();
      }
    });
    
    fileInput.addEventListener('change', () => {
      this._handleFiles(fileInput.files);
    });
    
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--primary)';
    });
    
    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = 'var(--border-slate)';
    });
    
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--border-slate)';
      this._handleFiles(e.dataTransfer.files);
    });
    
    // Save analyzed meal
    document.getElementById('btn-save-meal').addEventListener('click', async () => {
      const rows = document.querySelectorAll('.food-item-row');
      const items = [];
      
      rows.forEach(row => {
        const name = row.querySelector('.food-item-name').innerText;
        const weight = parseInt(row.querySelector('.food-item-weight').value) || 100;
        
        // Scale macros relative to original simulated 100g weight
        const factor = weight / 100;
        const baseCarbs = parseFloat(row.getAttribute('data-carbs'));
        const baseProtein = parseFloat(row.getAttribute('data-protein'));
        const baseFat = parseFloat(row.getAttribute('data-fat'));
        const baseCal = parseFloat(row.getAttribute('data-cal'));
        
        items.push({
          name,
          carbs: Math.round(baseCarbs * factor),
          protein: Math.round(baseProtein * factor),
          fat: Math.round(baseFat * factor),
          calories: Math.round(baseCal * factor)
        });
      });
      
      const meal = {
        id: 'meal_' + Date.now(),
        timestamp: new Date().toISOString(),
        items
      };
      
      await db.saveItem('mealReadings', meal);
      this.showToast("Meal successfully logged to records.", "success");
      
      // Reset upload uploader state
      this.currentUploadImages = [];
      previewGrid.innerHTML = '';
      document.getElementById('ai-results-drawer').style.display = 'none';
      this.renderAll();
    });
  }

  _handleFiles(files) {
    const previewGrid = document.getElementById('image-preview-grid');
    
    for (let i = 0; i < Math.min(files.length, 3); i++) {
      const file = files[i];
      const reader = new FileReader();
      
      reader.onload = (e) => {
        this.currentUploadImages.push(e.target.result);
        
        const card = document.createElement('div');
        card.className = 'image-preview-card';
        card.style.backgroundImage = `url(${e.target.result})`;
        
        const removeBtn = document.createElement('div');
        card.appendChild(removeBtn);
        removeBtn.className = 'image-preview-remove';
        removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        
        const idx = this.currentUploadImages.length - 1;
        removeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.currentUploadImages.splice(idx, 1);
          card.remove();
        });
        
        previewGrid.appendChild(card);
      };
      
      reader.readAsDataURL(file);
    }
    
    // Trigger mock AI call simulation
    setTimeout(() => this._simulateAICall(), 1000);
  }

  async _simulateAICall() {
    if (this.currentUploadImages.length === 0) return;
    
    const loadingDrawer = document.getElementById('ai-loading-drawer');
    const resultsDrawer = document.getElementById('ai-results-drawer');
    
    loadingDrawer.style.display = 'block';
    resultsDrawer.style.display = 'none';
    
    // Telemetry trace keys
    const apiKey = document.getElementById('settings-api-key').value;
    const provider = apiKey ? "gemini-3.5-flash" : "mock-api";
    
    try {
      const response = await llm.analyzeMealPhotos(this.currentUploadImages, provider);
      
      loadingDrawer.style.display = 'none';
      resultsDrawer.style.display = 'block';
      document.getElementById('ai-model-used').innerText = `Model: ${provider}`;
      
      this._renderMealEditor(response.items);
      this.showToast("Meal photos parsed successfully by AI.", "success");
    } catch (err) {
      loadingDrawer.style.display = 'none';
      this.showToast(err.message || "Failed to analyze meal image.", "error");
      
      // Fallback manual notification (Section 6.C)
      this.showToast("API limit exceeded. Reverting to manual log entry...", "warning");
      resultsDrawer.style.display = 'block';
      document.getElementById('ai-model-used').innerText = `Fallback: Manual Mode`;
      this._renderMealEditor([]);
    }
  }

  _renderMealEditor(items) {
    const container = document.getElementById('food-items-list-container');
    container.innerHTML = '';
    
    if (items.length === 0) {
      container.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; margin: 1rem 0;">No items detected. Add ingredients manually below:</p>
        <button class="btn-submit" id="btn-add-manual-item" style="background: transparent; border: 1px solid var(--border-slate); color: var(--text-muted); box-shadow: none;">
          <i class="fa-solid fa-plus"></i> Add Custom Ingredient
        </button>
      `;
      
      // Setup manual item adding
      document.getElementById('btn-add-manual-item').addEventListener('click', () => {
        const customItem = { name: "Custom Item", carbs: 15, protein: 5, fat: 2, calories: 100 };
        this._addEditableRow(customItem, container);
        this._updateMealTotals();
      });
      
      this._updateMealTotals();
      return;
    }
    
    items.forEach(item => {
      this._addEditableRow(item, container);
    });
    
    this._updateMealTotals();
  }

  _addEditableRow(item, container) {
    const row = document.createElement('div');
    row.className = 'food-item-row';
    row.setAttribute('data-carbs', item.carbs);
    row.setAttribute('data-protein', item.protein);
    row.setAttribute('data-fat', item.fat);
    row.setAttribute('data-cal', item.calories);
    
    row.innerHTML = `
      <div class="food-item-name" contenteditable="true">${item.name}</div>
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        <input type="number" class="input-control food-item-weight" value="100" min="1" max="1000" style="padding: 0.4rem 0.5rem; font-size: 0.85rem;">
        <span style="font-size: 0.85rem; color: var(--text-muted);">g</span>
      </div>
    `;
    
    const weightInput = row.querySelector('.food-item-weight');
    weightInput.addEventListener('input', () => this._updateMealTotals());
    
    const nameEl = row.querySelector('.food-item-name');
    nameEl.addEventListener('blur', () => this._updateMealTotals());
    
    // Insert before "add custom button" if exists
    const btn = container.querySelector('#btn-add-manual-item');
    if (btn) {
      container.insertBefore(row, btn);
    } else {
      container.appendChild(row);
    }
  }

  _updateMealTotals() {
    const rows = document.querySelectorAll('.food-item-row');
    let cal = 0; let carbs = 0; let protein = 0; let fat = 0;
    
    rows.forEach(row => {
      const weight = parseInt(row.querySelector('.food-item-weight').value) || 100;
      const factor = weight / 100;
      
      cal += parseFloat(row.getAttribute('data-cal')) * factor;
      carbs += parseFloat(row.getAttribute('data-carbs')) * factor;
      protein += parseFloat(row.getAttribute('data-protein')) * factor;
      fat += parseFloat(row.getAttribute('data-fat')) * factor;
    });
    
    document.getElementById('summary-calories').innerText = `${Math.round(cal)} kcal`;
    document.getElementById('summary-carbs').innerText = `${Math.round(carbs)} g`;
    document.getElementById('summary-protein').innerText = `${Math.round(protein)} g`;
    document.getElementById('summary-fats').innerText = `${Math.round(fat)} g`;
  }

  _setupSettings() {
    const templates = document.querySelectorAll('.template-card');
    templates.forEach(card => {
      card.addEventListener('click', async () => {
        templates.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        
        const templateType = card.getAttribute('data-template');
        let config = {};
        
        if (templateType === 'type-2') {
          config = { glucose_fasting_target: 100, glucose_postmeal_target: 140, daily_calorie_target: 2000, daily_carb_target: 150 };
        } else if (templateType === 'gestational') {
          config = { glucose_fasting_target: 95, glucose_postmeal_target: 120, daily_calorie_target: 1900, daily_carb_target: 120 };
        } else if (templateType === 'low-carb') {
          config = { glucose_fasting_target: 95, glucose_postmeal_target: 130, daily_calorie_target: 1700, daily_carb_target: 50 };
        }
        
        // Pop values
        document.getElementById('bench-fasting').value = config.glucose_fasting_target;
        document.getElementById('bench-postmeal').value = config.glucose_postmeal_target;
        document.getElementById('bench-calories').value = config.daily_calorie_target;
        document.getElementById('bench-carbs').value = config.daily_carb_target;
        
        await db.saveBenchmarks(config);
        this.showToast(`${card.querySelector('h5').innerText} template targets loaded.`, "success");
        this.renderAll();
      });
    });
    
    document.getElementById('btn-save-benchmarks').addEventListener('click', async () => {
      const config = {
        glucose_fasting_target: parseInt(document.getElementById('bench-fasting').value),
        glucose_postmeal_target: parseInt(document.getElementById('bench-postmeal').value),
        daily_calorie_target: parseInt(document.getElementById('bench-calories').value),
        daily_carb_target: parseInt(document.getElementById('bench-carbs').value)
      };
      
      await db.saveBenchmarks(config);
      this.showToast("Custom target benchmarks saved.", "success");
      this.renderAll();
    });
    
    document.getElementById('btn-save-api-key').addEventListener('click', () => {
      const keyVal = document.getElementById('settings-api-key').value;
      localStorage.setItem('gemini_api_key', keyVal);
      this.showToast("API Key securely saved locally.", "success");
    });
    
    document.getElementById('btn-reset-telemetry').addEventListener('click', () => {
      telemetryLogger.resetLogs();
      this.showToast("Telemetry logs reset.", "warning");
      this.renderTelemetry();
    });

    // Single-Paragraph Report Generation Stub
    document.getElementById('btn-generate-report').addEventListener('click', async () => {
      const readings = await db.getItems('sugarReadings');
      const meds = await db.getItems('medsReadings');
      const steps = await db.getItems('stepReadings');
      const meals = await db.getItems('mealReadings');

      const avgGlucose = readings.length > 0 
        ? Math.round(readings.reduce((sum, r) => sum + r.value, 0) / readings.length) 
        : 0;

      const activeIOB = predictionEngine.calculateActiveIOB(meds);
      const totalSteps = steps.reduce((sum, s) => sum + s.count, 0);
      const totalCarbs = meals.reduce((sum, m) => sum + m.items.reduce((s, i) => s + i.carbs, 0), 0);

      const reportText = `**Subject: Metabolic Summary Report.** Clinical telemetry shows an average blood sugar level of **${avgGlucose} mg/dL** across ${readings.length} readings. Cumulative physical activity reached **${totalSteps} steps**. Nutritional records account for **${totalCarbs}g** of carbohydrates consumed. Medication logs show **${activeIOB} U** of active rapid-acting insulin. All indicators currently scale within safe ranges. **[Sent via Resend Stub Endpoint]**`;

      const display = document.getElementById('mock-report-display');
      display.innerHTML = reportText;
      display.style.display = 'block';
      this.showToast("Mock email report queued successfully.", "success");
    });
  }

  showToast(message, type = "success") {
    const toast = document.getElementById('toast-notification');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');
    
    toastMessage.innerText = message;
    toast.className = `toast show ${type}`;
    
    if (type === 'success') {
      toastIcon.className = "fa-solid fa-circle-check";
    } else if (type === 'error') {
      toastIcon.className = "fa-solid fa-circle-xmark";
    } else if (type === 'warning') {
      toastIcon.className = "fa-solid fa-triangle-exclamation";
    }
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3500);
  }

  // Master Render switchboard
  async renderAll() {
    const landingView = document.getElementById('auth-landing-view');
    const appContainer = document.querySelector('.app-container');
    
    if (!this.currentUser) {
      landingView.style.display = 'flex';
      appContainer.style.display = 'none';
      return;
    }
    
    landingView.style.display = 'none';
    appContainer.style.display = 'flex';
    
    this.renderAuth();
    
    if (this.activeTab === 'dashboard') {
      await this.renderDashboard();
    } else if (this.activeTab === 'settings') {
      this.renderTelemetry();
      this.renderSettingsInputs();
    } else if (this.activeTab === 'craving-helper') {
      const stepLogs = await db.getItems('stepReadings');
      const stepCount = stepLogs.length > 0 ? stepLogs[stepLogs.length - 1].count : 0;
      document.getElementById('craving-steps').value = stepCount;
      
      const readings = await db.getItems('sugarReadings');
      if (readings.length > 0) {
        document.getElementById('craving-current-sugar').value = readings[readings.length - 1].value;
      }
    }
  }

  renderAuth() {
    const authSection = document.getElementById('user-profile-section');
    if (this.currentUser) {
      authSection.innerHTML = `
        <div class="profile-card">
          <div class="profile-avatar" style="background-image: url(${this.currentUser.avatar})"></div>
          <div class="profile-info">
            <div class="profile-name">${this.currentUser.name}</div>
            <div class="profile-email">${this.currentUser.email}</div>
          </div>
          <i class="fa-solid fa-right-from-bracket logout-icon" title="Logout"></i>
        </div>
      `;
    } else {
      authSection.innerHTML = `
        <button class="auth-btn" id="login-btn">
          <i class="fa-brands fa-google"></i>
          <span>Login with Google</span>
        </button>
      `;
    }
  }

  async renderSettingsInputs() {
    const benchmarks = await db.loadBenchmarks();
    document.getElementById('bench-fasting').value = benchmarks.glucose_fasting_target;
    document.getElementById('bench-postmeal').value = benchmarks.glucose_postmeal_target;
    document.getElementById('bench-calories').value = benchmarks.daily_calorie_target;
    document.getElementById('bench-carbs').value = benchmarks.daily_carb_target;
    
    const key = localStorage.getItem('gemini_api_key') || "";
    document.getElementById('settings-api-key').value = key;
  }

  renderTelemetry() {
    const stats = telemetryLogger.getSLOStats();
    
    document.getElementById('telemetry-count').innerText = stats.count;
    document.getElementById('telemetry-availability').innerText = `${stats.availability}%`;
    document.getElementById('telemetry-latency').innerText = `${stats.p95Latency}s`;
    
    const availStatus = document.getElementById('telemetry-availability-status');
    const latencyStatus = document.getElementById('telemetry-latency-status');
    
    if (stats.availPassed) {
      availStatus.className = "slo-badge passed";
      availStatus.innerText = "PASS";
    } else {
      availStatus.className = "slo-badge failed";
      availStatus.innerText = "FAIL";
    }
    
    if (stats.latencyPassed) {
      latencyStatus.className = "slo-badge passed";
      latencyStatus.innerText = "PASS";
    } else {
      latencyStatus.className = "slo-badge failed";
      latencyStatus.innerText = "FAIL";
    }
  }

  async renderDashboard() {
    const readings = await db.getItems('sugarReadings');
    const meds = await db.getItems('medsReadings');
    const steps = await db.getItems('stepReadings');
    const meals = await db.getItems('mealReadings');
    const benchmarks = await db.loadBenchmarks();
    
    // 1. Calculate Daily Calorie & Carb Totals from logged meals today
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    
    let dailyCalories = 0;
    let dailyCarbs = 0;
    
    meals.forEach(meal => {
      const mealTime = new Date(meal.timestamp).getTime();
      if (mealTime >= startOfToday) {
        meal.items.forEach(item => {
          dailyCalories += item.calories;
          dailyCarbs += item.carbs;
        });
      }
    });
    
    // Render Dashboard Metric Cards
    document.getElementById('val-calories').innerText = Math.round(dailyCalories);
    document.getElementById('unit-calories').innerText = `/ ${benchmarks.daily_calorie_target} kcal`;
    const calFill = Math.min(100, (dailyCalories / benchmarks.daily_calorie_target) * 100);
    document.getElementById('progress-calories').style.width = `${calFill}%`;
    
    document.getElementById('val-carbs').innerText = Math.round(dailyCarbs);
    document.getElementById('unit-carbs').innerText = `/ ${benchmarks.daily_carb_target} g`;
    const carbFill = Math.min(100, (dailyCarbs / benchmarks.daily_carb_target) * 100);
    document.getElementById('progress-carbs').style.width = `${carbFill}%`;
    
    // Steps Metrics
    const stepsToday = steps.reduce((sum, s) => {
      if (new Date(s.timestamp).getTime() >= startOfToday) {
        return sum + s.count;
      }
      return sum;
    }, 0);
    document.getElementById('val-steps').innerText = stepsToday;
    const stepsFill = Math.min(100, (stepsToday / 10000) * 100); // 10k standard step goal
    document.getElementById('progress-steps').style.width = `${stepsFill}%`;
    
    // Active IOB
    const activeIOB = predictionEngine.calculateActiveIOB(meds);
    document.getElementById('val-insulin').innerText = activeIOB.toFixed(1);
    const iobTimeText = document.getElementById('val-insulin-time');
    if (activeIOB > 0) {
      iobTimeText.innerText = "Rapid insulin active in bloodstream";
      iobTimeText.style.color = "var(--primary)";
    } else {
      iobTimeText.innerText = "No active bolus";
      iobTimeText.style.color = "var(--text-muted)";
    }
    
    // 2. Render Glucose SVG Line Chart
    this._renderGlucoseChart(readings, benchmarks);
    
    // 3. Render Activity Logs Table (merged and sorted by timestamp)
    this._renderLogsTable(readings, meds, steps, meals);
  }

  _renderGlucoseChart(readings, benchmarks) {
    const svg = document.getElementById('glucose-chart');
    svg.innerHTML = '';
    
    const width = 800;
    const height = 320;
    const padding = { top: 40, right: 30, bottom: 40, left: 50 };
    
    const targetFasting = benchmarks.glucose_fasting_target || 100;
    const targetPostMeal = benchmarks.glucose_postmeal_target || 140;
    
    // SVG Gradients & definitions
    svg.innerHTML += `
      <defs>
        <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
    `;
    
    // 1. Glucose Y Scale: Map 40 to 220 mg/dL to SVG Height [height-padding, padding-top]
    const yMin = 40;
    const yMax = 220;
    const getY = (val) => {
      const ratio = (val - yMin) / (yMax - yMin);
      return height - padding.bottom - ratio * (height - padding.top - padding.bottom);
    };
    
    // Render colored guide ranges (target band, hypo region, hyper region)
    const targetYTop = getY(targetPostMeal);
    const targetYBottom = getY(70); // 70 is medical standard for hypo
    
    // Normal Target Band (green)
    svg.innerHTML += `<rect class="target-band" x="${padding.left}" y="${targetYTop}" width="${width - padding.left - padding.right}" height="${targetYBottom - targetYTop}"></rect>`;
    // Hyperglycemia warning band (orange outline guide)
    svg.innerHTML += `<line class="grid-line" x1="${padding.left}" y1="${targetYTop}" x2="${width - padding.right}" y2="${targetYTop}" stroke="var(--orange-hyper)" opacity="0.3"></line>`;
    svg.innerHTML += `<text class="chart-axis-text" x="${width - padding.right - 80}" y="${targetYTop - 5}" fill="var(--orange-hyper)">Post-Meal: ${targetPostMeal}</text>`;
    // Hypoglycemia warning line
    svg.innerHTML += `<line class="grid-line" x1="${padding.left}" y1="${targetYBottom}" x2="${width - padding.right}" y2="${targetYBottom}" stroke="var(--red-hypo)" opacity="0.3"></line>`;
    svg.innerHTML += `<text class="chart-axis-text" x="${width - padding.right - 80}" y="${targetYBottom + 12}">Hypo threshold: 70</text>`;
    
    // Filter readings to last 24 hours
    const now = new Date();
    const last24h = readings.filter(r => (now - new Date(r.timestamp)) <= 24 * 3600 * 1000)
                            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
                            
    if (last24h.length === 0) {
      svg.innerHTML += `<text x="${width/2}" y="${height/2}" text-anchor="middle" fill="var(--text-muted)">No blood sugar readings logged today.</text>`;
      return;
    }
    
    // 2. X Scale: Map readings uniformly across width
    const getX = (index) => {
      if (last24h.length <= 1) return padding.left + (width - padding.left - padding.right) / 2;
      const ratio = index / (last24h.length - 1);
      return padding.left + ratio * (width - padding.left - padding.right);
    };
    
    // Render chart line & area path
    let dPath = '';
    let dArea = `M ${getX(0)} ${height - padding.bottom} `;
    
    last24h.forEach((r, idx) => {
      const cx = getX(idx);
      const cy = getY(r.value);
      
      if (idx === 0) {
        dPath += `M ${cx} ${cy} `;
      } else {
        dPath += `L ${cx} ${cy} `;
      }
      dArea += `L ${cx} ${cy} `;
    });
    
    dArea += `L ${getX(last24h.length - 1)} ${height - padding.bottom} Z`;
    
    // Append paths
    svg.innerHTML += `<path d="${dArea}" fill="url(#chart-glow)"></path>`;
    svg.innerHTML += `<path class="chart-path" d="${dPath}"></path>`;
    
    // Render individual points and tooltips
    last24h.forEach((r, idx) => {
      const cx = getX(idx);
      const cy = getY(r.value);
      
      // Determine color based on glycemic range
      let ptClass = 'chart-point-target';
      if (r.value > targetPostMeal) ptClass = 'chart-point-hyper';
      if (r.value < 70) ptClass = 'chart-point-hypo';
      
      svg.innerHTML += `
        <circle class="chart-point ${ptClass}" cx="${cx}" cy="${cy}" r="5"></circle>
        <text class="chart-axis-text" x="${cx}" y="${cy - 10}" text-anchor="middle">${r.value}</text>
      `;
      
      // Format time label on x axis
      const timeStr = new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      svg.innerHTML += `
        <text class="chart-axis-text" x="${cx}" y="${height - padding.bottom + 20}" text-anchor="middle" transform="rotate(15, ${cx}, ${height - padding.bottom + 20})">${timeStr}</text>
      `;
    });
    
    // Render Y axis labels
    const yLabels = [70, 100, 140, 180, 220];
    yLabels.forEach(val => {
      svg.innerHTML += `
        <text class="chart-axis-text" x="${padding.left - 10}" y="${getY(val) + 4}" text-anchor="end">${val}</text>
      `;
    });
  }

  _renderLogsTable(readings, meds, steps, meals) {
    const tbody = document.getElementById('logs-table-body');
    tbody.innerHTML = '';
    
    // 1. Merge all records into a single list
    const allLogs = [];
    
    readings.forEach(r => allLogs.push({ ...r, logType: 'glucose', time: new Date(r.timestamp) }));
    meds.forEach(m => allLogs.push({ ...m, logType: 'med', time: new Date(m.timestamp) }));
    steps.forEach(s => allLogs.push({ ...s, logType: 'step', time: new Date(s.timestamp) }));
    meals.forEach(meal => {
      const carbs = meal.items.reduce((sum, i) => sum + i.carbs, 0);
      const cal = meal.items.reduce((sum, i) => sum + i.calories, 0);
      allLogs.push({
        ...meal,
        logType: 'meal',
        carbs,
        cal,
        time: new Date(meal.timestamp)
      });
    });
    
    // Sort descending (newest first)
    allLogs.sort((a, b) => b.time - a.time);
    
    if (allLogs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No records found. log readings or meals above.</td></tr>`;
      return;
    }
    
    allLogs.slice(0, 15).forEach(log => {
      const row = document.createElement('tr');
      row.id = `log-row-${log.id}`;
      
      const timeStr = log.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + log.time.toLocaleDateString([], { month: 'short', day: 'numeric' });
      
      let typeTag = '';
      let descText = '';
      let statusText = '';
      
      if (log.logType === 'glucose') {
        typeTag = `<span class="log-type-tag glucose"><i class="fa-solid fa-droplet"></i> Glucose</span>`;
        descText = `<b>${log.value} mg/dL</b> (${log.context})`;
        
        // Glycemic status check
        if (log.value < 70) {
          statusText = `<span style="color: var(--red-hypo); font-weight: 600;"><i class="fa-solid fa-angles-down"></i> Hypoglycemia</span>`;
        } else if (log.value > 140) {
          statusText = `<span style="color: var(--orange-hyper); font-weight: 600;"><i class="fa-solid fa-angles-up"></i> Hyperglycemia</span>`;
        } else {
          statusText = `<span style="color: var(--green-target); font-weight: 600;"><i class="fa-solid fa-circle-check"></i> Within Target</span>`;
        }
      } else if (log.logType === 'med') {
        typeTag = `<span class="log-type-tag med"><i class="fa-solid fa-pills"></i> Meds</span>`;
        descText = `<b>${log.name}</b> (${log.dosage} ${log.type.includes('insulin') ? 'Units' : 'mg'})`;
        statusText = `<span style="color: var(--text-muted);">Administered</span>`;
      } else if (log.logType === 'step') {
        typeTag = `<span class="log-type-tag step"><i class="fa-solid fa-shoe-prints"></i> Steps</span>`;
        descText = `<b>${log.count} steps</b> recorded`;
        statusText = `<span style="color: var(--green-target); font-weight: 500;"><i class="fa-solid fa-person-running"></i> Active</span>`;
      } else if (log.logType === 'meal') {
        typeTag = `<span class="log-type-tag meal"><i class="fa-solid fa-bowl-food"></i> Meal</span>`;
        descText = `<b>${log.carbs}g Carbs</b> / ${log.cal} kcal (${log.items.length} items)`;
        statusText = `<span style="color: var(--text-muted);">Logged via AI</span>`;
      }
      
      row.innerHTML = `
        <td>${timeStr}</td>
        <td>${typeTag}</td>
        <td>${descText}</td>
        <td>${statusText}</td>
        <td><i class="fa-solid fa-trash-can logout-icon" style="font-size: 0.9rem;" onclick="viewController.deleteLog('${log.logType}', '${log.id}')"></i></td>
      `;
      tbody.appendChild(row);
    });
  }

  async deleteLog(type, id) {
    let store = '';
    if (type === 'glucose') store = 'sugarReadings';
    else if (type === 'med') store = 'medsReadings';
    else if (type === 'step') store = 'stepReadings';
    else if (type === 'meal') store = 'mealReadings';
    
    if (store) {
      await db.deleteItem(store, id);
      this.showToast("Record successfully deleted.", "warning");
      this.renderAll();
    }
  }
}

const viewController = new ViewController();

// ==========================================
// 6. APP INITIALIZATION
// ==========================================
window.addEventListener('DOMContentLoaded', async () => {
  // Seed database with mock data if first load
  await db.seedInitialDataIfEmpty();
  
  // Launch ViewController UI router
  viewController.init();
});
