/* ============================================================
   FAKE NEWS DETECTOR — script.js
   Handles:
     1. Auth page  → login / signup with localStorage
     2. Dashboard  → detection logic, results, history
   ============================================================ */

/* ──────────────────────────────────────────────────────────
   SECTION 1: PAGE DETECTION
   Determine which page we're on and run the right init code
   ────────────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  const onAuth      = !!document.getElementById("loginForm");
  const onDashboard = !!document.getElementById("checkBtn");

  if (onAuth)      initAuthPage();
  if (onDashboard) initDashboard();
});


/* ============================================================
   SECTION 2: AUTH PAGE LOGIC
   ============================================================ */
function initAuthPage() {
  // If user is already logged in, send them to the dashboard
  if (localStorage.getItem("fnd_currentUser")) {
    window.location.href = "dashboard.html";
  }

  // Live password-strength meter on signup form
  const pwInput = document.getElementById("signupPassword");
  if (pwInput) {
    pwInput.addEventListener("input", () => {
      updatePasswordStrength(pwInput.value);
    });
  }
}

/* ─── Tab Switching (Login ↔ Signup) ─── */
function switchTab(tab) {
  const loginForm  = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const loginTab   = document.getElementById("loginTab");
  const signupTab  = document.getElementById("signupTab");
  const slider     = document.getElementById("tabSlider");
  const msg        = document.getElementById("authMsg");

  // Clear message when switching tabs
  msg.className = "auth-msg";
  msg.textContent = "";

  if (tab === "login") {
    loginForm.classList.add("active-form");
    signupForm.classList.remove("active-form");
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    slider.classList.remove("right");
  } else {
    signupForm.classList.add("active-form");
    loginForm.classList.remove("active-form");
    signupTab.classList.add("active");
    loginTab.classList.remove("active");
    slider.classList.add("right");
  }
}

/* ─── Password Visibility Toggle ─── */
function togglePw(inputId, icon) {
  const input = document.getElementById(inputId);
  if (input.type === "password") {
    input.type = "text";
    icon.textContent = "🙈";
  } else {
    input.type = "password";
    icon.textContent = "👁️";
  }
}

/* ─── Password Strength Meter ─── */
function updatePasswordStrength(pw) {
  const fill  = document.getElementById("pwFill");
  const label = document.getElementById("pwStrengthLabel");
  if (!fill) return;

  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const levels = [
    { label: "",        color: "transparent", width: "0%" },
    { label: "Weak",    color: "#ff4d4d",     width: "25%" },
    { label: "Fair",    color: "#ffc107",     width: "50%" },
    { label: "Good",    color: "#00b0d4",     width: "75%" },
    { label: "Strong",  color: "#00e676",     width: "100%" },
  ];

  const lvl = levels[Math.min(score, 4)];
  fill.style.width      = lvl.width;
  fill.style.background = lvl.color;
  label.textContent     = lvl.label;
  label.style.color     = lvl.color;
}

/* ─── Validation Helpers ─── */
function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}
function clearErrors(...ids) {
  ids.forEach(id => showFieldError(id, ""));
}
function showAuthMsg(text, type) {
  const msg = document.getElementById("authMsg");
  msg.textContent = text;
  msg.className   = "auth-msg " + type; // "error" or "success"
}

/* ─── LOGIN Handler ─── */
function handleLogin(e) {
  e.preventDefault();
  clearErrors("loginUsernameErr", "loginPasswordErr");

  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  let valid = true;

  // Basic validation
  if (!username) { showFieldError("loginUsernameErr", "Username is required."); valid = false; }
  if (!password) { showFieldError("loginPasswordErr", "Password is required."); valid = false; }
  if (!valid) return;

  // Check localStorage for registered users
  const users = JSON.parse(localStorage.getItem("fnd_users") || "[]");
  const user  = users.find(u => u.username === username && u.password === password);

  if (!user) {
    showAuthMsg("❌ Invalid username or password.", "error");
    return;
  }

  // Save session and redirect
  localStorage.setItem("fnd_currentUser", JSON.stringify(user));
  showAuthMsg("✅ Login successful! Redirecting…", "success");
  setTimeout(() => { window.location.href = "dashboard.html"; }, 900);
}

/* ─── SIGNUP Handler ─── */
function handleSignup(e) {
  e.preventDefault();
  clearErrors("signupUsernameErr", "signupEmailErr", "signupPasswordErr");

  const username = document.getElementById("signupUsername").value.trim();
  const email    = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;
  let valid = true;

  // Validation rules
  if (!username || username.length < 3) {
    showFieldError("signupUsernameErr", "Username must be at least 3 characters.");
    valid = false;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError("signupEmailErr", "Enter a valid email address.");
    valid = false;
  }
  if (!password || password.length < 6) {
    showFieldError("signupPasswordErr", "Password must be at least 6 characters.");
    valid = false;
  }
  if (!valid) return;

  // Check if username already taken
  const users = JSON.parse(localStorage.getItem("fnd_users") || "[]");
  if (users.find(u => u.username === username)) {
    showFieldError("signupUsernameErr", "Username already taken. Choose another.");
    return;
  }

  // Save new user
  const newUser = { username, email, password };
  users.push(newUser);
  localStorage.setItem("fnd_users", JSON.stringify(users));

  // Auto-login and redirect
  localStorage.setItem("fnd_currentUser", JSON.stringify(newUser));
  showAuthMsg("🎉 Account created! Redirecting to dashboard…", "success");
  setTimeout(() => { window.location.href = "dashboard.html"; }, 1000);
}


/* ============================================================
   SECTION 3: DASHBOARD LOGIC
   ============================================================ */
function initDashboard() {
  // Guard: if not logged in, go to login page
  const userRaw = localStorage.getItem("fnd_currentUser");
  if (!userRaw) {
    window.location.href = "index.html";
    return;
  }

  // Greet the user
  const user = JSON.parse(userRaw);
  const welcomeEl = document.getElementById("welcomeMsg");
  if (welcomeEl) welcomeEl.textContent = `👋 ${user.username}`;

  // Set up live character/word counter on textarea
  const ta = document.getElementById("newsArticle");
  if (ta) {
    ta.addEventListener("input", () => {
      const txt = ta.value;
      document.getElementById("charCount").textContent = `${txt.length} characters`;
      const words = txt.trim() === "" ? 0 : txt.trim().split(/\s+/).length;
      document.getElementById("wordCount").textContent = `${words} words`;
    });
  }

  // Hide result section initially
  document.getElementById("resultSection").style.display = "none";

  // Render history from localStorage
  renderHistory();
}

/* ─── Logout ─── */
function logout() {
  localStorage.removeItem("fnd_currentUser");
  window.location.href = "index.html";
}

/* ─── Input Tab Switcher (URL ↔ Article) ─── */
function switchInputTab(tab) {
  const urlPanel     = document.getElementById("urlInput");
  const articlePanel = document.getElementById("articleInput");
  const urlBtn       = document.getElementById("urlTabBtn");
  const articleBtn   = document.getElementById("articleTabBtn");

  if (tab === "url") {
    urlPanel.classList.add("active-panel");
    articlePanel.classList.remove("active-panel");
    urlBtn.classList.add("active");
    articleBtn.classList.remove("active");
  } else {
    articlePanel.classList.add("active-panel");
    urlPanel.classList.remove("active-panel");
    articleBtn.classList.add("active");
    urlBtn.classList.remove("active");
  }
}


/* ============================================================
   SECTION 4: FAKE NEWS DETECTION ENGINE
   ============================================================ */

/* ─── Suspicious keyword lists ─── */
const SUSPICIOUS_WORDS = [
  "shocking", "breaking", "100% cure", "guarantee", "guaranteed",
  "miracle", "exposed", "secret", "coverup", "cover-up", "conspiracy",
  "they don't want you to know", "mainstream media won't tell",
  "banned", "censored", "whistleblower", "urgent", "share before deleted",
  "wake up", "sheeple", "deep state", "illuminati", "new world order",
  "you won't believe", "mind-blowing", "incredible secret", "one weird trick",
  "scientists hate", "doctors hate", "cure all", "instant cure", "quick fix",
  "exclusive", "sensational", "hoax", "fraud exposed", "unbelievable truth"
];

/* ─── Credible domain patterns ─── */
const CREDIBLE_DOMAINS = [
  "bbc.com", "bbc.co.uk", "reuters.com", "apnews.com", "npr.org",
  "theguardian.com", "nytimes.com", "washingtonpost.com", "economist.com",
  "bloomberg.com", "wsj.com", "ft.com", "theatlantic.com", "nature.com",
  "science.org", "who.int", "cdc.gov", "nih.gov", "nasa.gov",
  "gov.uk", "europa.eu", "un.org", "ndtv.com", "thehindu.com",
  "hindustantimes.com", "livemint.com", "business-standard.com"
];

/* ─── Suspicious domain patterns ─── */
const SUSPICIOUS_DOMAIN_PATTERNS = [
  /news24x7now/, /realtruth/, /wakeupamerica/, /beforeitsnews/,
  /zerohedge/, /infowars/, /naturalnews/, /worldnewsdailyreport/,
  /empirenews/, /worldtruth/, /abcnews\.com\.co/, /nationalreport/,
  /huzlers/, /theonion/, /clickhole/, /satirewire/, /thespoof/,
  /\d{4,}/, /[a-z]{20,}/, /free.*news/, /truth.*exposed/
];

/* ─── Main Detection Function ─── */
function analyzeContent(text, url) {
  let score = 70;  // Start neutral
  const flags = [];
  const details = [];
  let sourceText = text || url || "";

  /* 1. Check for suspicious keywords in article text */
  const foundWords = [];
  if (text) {
    const lowerText = text.toLowerCase();
    SUSPICIOUS_WORDS.forEach(word => {
      if (lowerText.includes(word.toLowerCase())) {
        foundWords.push(word);
      }
    });
  }

  if (foundWords.length > 0) {
    const deduction = Math.min(foundWords.length * 10, 45);
    score -= deduction;
    flags.push(...foundWords);
    details.push(`Found ${foundWords.length} suspicious keyword(s): "${foundWords.join('", "')}".`);
  }

  /* 2. Check URL domain credibility */
  if (url && url.trim()) {
    const lowerUrl = url.toLowerCase();

    // Check known credible domains → boost score
    const isTrusted = CREDIBLE_DOMAINS.some(d => lowerUrl.includes(d));
    if (isTrusted) {
      score += 18;
      details.push("URL belongs to a recognized credible news source.");
    }

    // Check suspicious domain patterns → lower score
    const isSuspicious = SUSPICIOUS_DOMAIN_PATTERNS.some(rx => rx.test(lowerUrl));
    if (isSuspicious) {
      score -= 30;
      flags.push("Suspicious domain");
      details.push("The URL's domain matches patterns commonly associated with misinformation sites.");
    }

    // Very short or random-looking domain
    try {
      const hostname = new URL(url).hostname.replace("www.", "");
      if (!isTrusted && hostname.length > 25) {
        score -= 10;
        flags.push("Unusually long domain");
        details.push("The domain name appears unusually long or random.");
      }
    } catch (_) {
      // Invalid URL
      score -= 8;
      flags.push("Invalid URL format");
      details.push("The URL does not appear to be properly formatted.");
    }
  }

  /* 3. Text length analysis */
  if (text) {
    const wordCount = text.trim().split(/\s+/).length;
    if (wordCount < 30) {
      score -= 8;
      details.push("Article is very short — credible news is typically more detailed.");
    }
    // Excessive ALL CAPS
    const capsRatio = (text.match(/[A-Z]/g) || []).length / (text.length || 1);
    if (capsRatio > 0.3) {
      score -= 10;
      flags.push("Excessive CAPS");
      details.push("Excessive use of capital letters, a common manipulation tactic.");
    }
    // Multiple exclamation marks
    const exclamCount = (text.match(/!/g) || []).length;
    if (exclamCount >= 3) {
      score -= 8;
      flags.push("Emotional punctuation");
      details.push(`Multiple exclamation marks (${exclamCount}) detected — may indicate sensationalism.`);
    }
  }

  /* 4. Clamp score to 0–100 */
  score = Math.max(0, Math.min(100, Math.round(score)));

  /* 5. Determine verdict */
  let verdict;
  if (score >= 65)      verdict = "Likely Real";
  else if (score >= 35) verdict = "Suspicious";
  else                  verdict = "Fake";

  /* 6. Build explanation */
  let explanation;
  if (verdict === "Likely Real") {
    explanation = details.length > 0
      ? `This content shows minor concerns, but overall appears credible. ${details.join(" ")}`
      : "No major red flags detected. The content appears to be from a credible source with no suspicious language patterns.";
  } else if (verdict === "Suspicious") {
    explanation = `This content raises several concerns. ${details.join(" ")} Verify with a trusted source before sharing.`;
  } else {
    explanation = `This content shows strong indicators of misinformation. ${details.join(" ")} Do NOT share without thorough fact-checking from multiple reliable sources.`;
  }

  return { score, verdict, flags, explanation, foundWords, sourceText };
}


/* ============================================================
   SECTION 5: CHECK AUTHENTICITY (UI Handler)
   ============================================================ */
function checkAuthenticity() {
  const url     = document.getElementById("newsUrl").value.trim();
  const article = document.getElementById("newsArticle").value.trim();

  // Determine active tab
  const urlActive = document.getElementById("urlInput").classList.contains("active-panel");

  // Must have some input
  if (urlActive && !url) {
    showToast("⚠️ Please enter a URL to check.");
    return;
  }
  if (!urlActive && !article) {
    showToast("⚠️ Please paste or write an article to check.");
    return;
  }

  // Show loading state
  const btn      = document.getElementById("checkBtn");
  const btnText  = document.getElementById("checkBtnText");
  const loader   = document.getElementById("btnLoader");
  btn.disabled       = true;
  btnText.textContent = "Analyzing…";
  loader.style.display = "block";

  // Simulate async analysis delay (realistic feel)
  setTimeout(() => {
    const result = analyzeContent(article, url);
    displayResult(result, url, article);

    // Save to history
    saveToHistory(result, url, article);
    renderHistory();

    // Reset button
    btn.disabled        = false;
    btnText.textContent = "🔍 Check Authenticity";
    loader.style.display = "none";

    // Scroll to result
    document.getElementById("resultSection").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 1600);
}


/* ============================================================
   SECTION 6: DISPLAY RESULT
   ============================================================ */
function displayResult(result, url, article) {
  const section = document.getElementById("resultSection");
  section.style.display = "block";

  /* ─ Badge ─ */
  const badge = document.getElementById("resultBadge");
  const verdictMap = {
    "Likely Real": { cls: "badge-real",       icon: "✅" },
    "Suspicious":  { cls: "badge-suspicious", icon: "⚠️" },
    "Fake":        { cls: "badge-fake",       icon: "❌" },
  };
  const vm = verdictMap[result.verdict];
  badge.textContent = vm.icon;
  badge.className   = "result-badge " + vm.cls;

  /* ─ Label ─ */
  const label = document.getElementById("resultLabel");
  label.textContent = result.verdict;
  label.className   = "result-label " + result.verdict.toLowerCase().replace(" ", "");

  /* ─ Date ─ */
  document.getElementById("resultDate").textContent =
    "Checked on: " + new Date().toLocaleString();

  /* ─ Score bar animation ─ */
  document.getElementById("scoreVal").textContent = result.score + "/100";
  // Reset first for re-animation
  const fill = document.getElementById("scoreBarFill");
  fill.style.width = "0%";
  setTimeout(() => { fill.style.width = result.score + "%"; }, 50);

  /* ─ Flags list ─ */
  const flagsEl = document.getElementById("flagsList");
  if (result.flags.length === 0) {
    flagsEl.innerHTML = "<span style='color:var(--green)'>✅ None detected.</span>";
  } else {
    flagsEl.innerHTML = result.flags
      .map(f => `<span class="flag-tag">⛔ ${f}</span>`)
      .join("");
  }

  /* ─ Highlighted suspicious words in article text ─ */
  const hlEl = document.getElementById("highlightText");
  if (article && result.foundWords.length > 0) {
    let highlighted = article;
    result.foundWords.forEach(word => {
      const regex = new RegExp(`(${escapeRegex(word)})`, "gi");
      highlighted = highlighted.replace(regex, `<span class="hl-word">$1</span>`);
    });
    // Show first ~300 chars to avoid overflow
    const preview = highlighted.length > 600
      ? highlighted.substring(0, 600) + "…"
      : highlighted;
    hlEl.innerHTML = preview;
  } else if (url) {
    hlEl.innerHTML = `<span style='color:var(--text-dim)'>URL analyzed: <code style='color:var(--accent);font-size:0.8rem'>${url}</code></span>`;
  } else {
    hlEl.innerHTML = "<span style='color:var(--text-dim)'>No suspicious words in text.</span>";
  }

  /* ─ Explanation ─ */
  document.getElementById("explanationText").textContent = result.explanation;
}

/* Escape special regex chars in keyword */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


/* ============================================================
   SECTION 7: HISTORY (localStorage)
   ============================================================ */
function saveToHistory(result, url, article) {
  const history = JSON.parse(localStorage.getItem("fnd_history") || "[]");

  const entry = {
    id:       Date.now(),
    date:     new Date().toLocaleString(),
    snippet:  url || article.substring(0, 80) || "—",
    score:    result.score,
    verdict:  result.verdict,
  };

  // Newest first, keep max 20 entries
  history.unshift(entry);
  if (history.length > 20) history.pop();
  localStorage.setItem("fnd_history", JSON.stringify(history));
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("fnd_history") || "[]");
  const container = document.getElementById("historyList");
  const section   = document.getElementById("historySection");
  if (!container) return;

  if (history.length === 0) {
    container.innerHTML = '<p class="no-history">No previous checks yet.</p>';
    return;
  }

  section.style.display = "block";

  const verdictClass = {
    "Likely Real": "real",
    "Suspicious":  "suspicious",
    "Fake":        "fake",
  };

  container.innerHTML = history.map(entry => {
    const cls = verdictClass[entry.verdict] || "suspicious";
    return `
      <div class="history-item">
        <div class="history-dot dot-${cls}"></div>
        <div class="history-content">
          <div class="history-snippet">${escapeHtml(entry.snippet)}</div>
          <div class="history-meta">${entry.date} · ${entry.verdict}</div>
        </div>
        <div class="history-score score-${cls}">${entry.score}/100</div>
      </div>
    `;
  }).join("");
}

function clearHistory() {
  localStorage.removeItem("fnd_history");
  renderHistory();
  showToast("🗑️ History cleared.");
}

/* Prevent XSS in history snippets */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}


/* ============================================================
   SECTION 8: TOAST NOTIFICATION
   ============================================================ */
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}
