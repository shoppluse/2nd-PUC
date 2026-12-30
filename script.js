// Deployed Google Apps Script Web App URL (/exec)
const API_URL = "https://script.google.com/macros/s/AKfycbzadceE5vx9IFAWA-U1Zvq03_B5ZupqyxshBcsg8FasVBee2-lYj0nFoQV0zFZGE6GAdQ/exec";

// Session expires every 4 days (in milliseconds)
const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;
const SESSION_KEY = "studytracker_session";

function showMsg(elId, text, isError = false) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = text;
  el.className = "status-msg " + (isError ? "err" : "ok");
}

function saveSession(username, password, fullName, sheetName) {
  const payload = {
    username,
    password,
    fullName,
    sheetName,
    loginTime: Date.now()
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
}

function getValidSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (!s.username || !s.password || !s.loginTime) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    // Check 4-day expiry
    if (Date.now() - s.loginTime > FOUR_DAYS_MS) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "index.html";
}

function daysRemainingInSession(session) {
  const msLeft = FOUR_DAYS_MS - (Date.now() - session.loginTime);
  return Math.max(0, (msLeft / (1000 * 60 * 60 * 24)).toFixed(1));
}

// API Helpers
async function apiGet(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_URL}?${qs}`);
  return res.json();
}

async function apiPost(body) {
  const res = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  return res.json();
}

// Excel Export (requires SheetJS loaded in HTML)
function exportLogsToExcel(username, logs) {
  if (typeof XLSX === "undefined") {
    alert("Excel library not loaded yet. Please check your internet connection.");
    return;
  }
  const rows = logs.map((l) => ({
    Date: l.date,
    Subject: l.subject,
    Topic: l.topic,
    Hours: l.hours,
    Status: l.status,
    Notes: l.notes
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Date: "", Subject: "", Topic: "", Hours: 0, Status: "", Notes: "" }]);
  XLSX.utils.book_append_sheet(wb, ws, "Study_History");
  XLSX.writeFile(wb, `${username}_Study_Progress.xlsx`);
}

// Register Service Worker for PWA Installation
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.error("SW registration failed:", err);
    });
  });
}
