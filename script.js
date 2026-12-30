const API_URL = "https://script.google.com/macros/s/AKfycbzadceE5vx9IFAWA-U1Zvq03_B5ZupqyxshBcsg8FasVBee2-lYj0nFoQV0zFZGE6GAdQ/exec";

const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;
const SESSION_KEY = "studytracker_session";
const DEVICE_KEY = "studytracker_device_id";

// Complete 2027 2nd PUC Timetable Catalog (Exam 1 Main Dates)
const ALL_EXAMS = [
  // Languages
  { name: "Kannada", code: "01", group: "Language", date: "2027-02-27", label: "27 Feb 2027 (Sat)" },
  { name: "Arabic", code: "11", group: "Language", date: "2027-02-27", label: "27 Feb 2027 (Sat)" },
  { name: "English", code: "02", group: "Core", date: "2027-03-01", label: "1 Mar 2027 (Mon)" },
  { name: "Tamil", code: "04", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Telugu", code: "05", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Malayalam", code: "06", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Marathi", code: "07", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Urdu", code: "08", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Sanskrit", code: "09", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "French", code: "12", group: "Language", date: "2027-03-02", label: "2 Mar 2027 (Tue)" },
  { name: "Hindi", code: "03", group: "Language", date: "2027-03-17", label: "17 Mar 2027 (Wed)" },
  // Core & Electives
  { name: "Accountancy", code: "30", group: "Core", date: "2027-03-05", label: "5 Mar 2027 (Fri)" },
  { name: "Basic Mathematics", code: "75", group: "Elective", date: "2027-03-08", label: "8 Mar 2027 (Mon)" },
  { name: "Economics", code: "22", group: "Core", date: "2027-03-09", label: "9 Mar 2027 (Tue)" },
  { name: "Business Studies", code: "27", group: "Core", date: "2027-03-12", label: "12 Mar 2027 (Fri)" },
  { name: "Computer Science", code: "41", group: "Elective", date: "2027-03-15", label: "15 Mar 2027 (Mon)" },
  { name: "Political Science", code: "29", group: "Elective", date: "2027-03-15", label: "15 Mar 2027 (Mon)" },
  { name: "Statistics", code: "31", group: "Elective", date: "2027-03-16", label: "16 Mar 2027 (Tue)" },
  { name: "History", code: "21", group: "Elective", date: "2027-03-18", label: "18 Mar 2027 (Thu)" }
];

// Sort any list of subject names chronologically by Exam 1 Date
function sortSubjectsByExamDate(subjectNames) {
  return [...(subjectNames || [])]
    .map(name => {
      const found = ALL_EXAMS.find(e => e.name.toLowerCase() === String(name).toLowerCase());
      return found || { name, code: "-", group: "Other", date: "9999-12-31", label: "TBA" };
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = "DEV_" + Math.random().toString(36).substring(2, 10) + "_" + Date.now().toString(36);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

function showMsg(elId, text, isError = false) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = text;
  el.className = "status-msg " + (isError ? "err" : "ok");
}

function saveSession(username, password, fullName, sheetName) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    username,
    password,
    fullName,
    sheetName,
    loginTime: Date.now()
  }));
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

async function logout() {
  const s = getValidSession();
  if (s) {
    try {
      await apiPost({ action: "logout", username: s.username, deviceId: getDeviceId() });
    } catch {}
  }
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
}

function daysRemainingInSession(session) {
  const msLeft = FOUR_DAYS_MS - (Date.now() - session.loginTime);
  return Math.max(0, (msLeft / (1000 * 60 * 60 * 24)).toFixed(1));
}

function daysUntil(dateStr) {
  if (!dateStr || dateStr === "9999-12-31") return "-";
  const diff = Math.ceil((new Date(dateStr + "T09:00:00") - new Date()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? `${diff} days left` : "Done";
}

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

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(err => console.error("SW failed:", err));
  });
}
