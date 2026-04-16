/**
 * ═══════════════════════════════════════════════════════════════
 *  PORTFOLIO APP — Firebase v10 Modular SDK + Image Upload
 *  Admin: rv006090@gmail.com
 * ═══════════════════════════════════════════════════════════════
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

/* ── Firebase Config ─────────────────────────────────────────── */
const firebaseConfig = {
  apiKey: "AIzaSyAjAviISf4iZeVEtpDrQh2YMYgnbvot6nQ",
  authDomain: "portfolio-project-a31be.firebaseapp.com",
  projectId: "portfolio-project-a31be",
  storageBucket: "portfolio-project-a31be.firebasestorage.app",
  messagingSenderId: "682258323105",
  appId: "1:682258323105:web:0b5984ac11280ef8aa02e0",
  measurementId: "G-W0PRKR2K6P"
};

/* ── Initialize Firebase ────────────────────────────────────── */
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

/* ── App State ──────────────────────────────────────────────── */
const ADMIN_EMAIL = "rv006090@gmail.com";
let currentUser = null;
let allProjects = [];
let activeCategory = "all";
let projectToDelete = null;
let profileData = {};
let unsubProjects = null;
let unsubProfile = null;

/* ── Helpers ──────────────────────────────────────────────── */
const $ = id => document.getElementById(id);

function showModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add("open");
  document.body.style.overflow = "hidden";
}

function hideModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove("open");
  document.body.style.overflow = "";
}

function showAlert(elId, msg, type = "error") {
  const el = $(elId);
  if (!el) return;
  el.className = `alert alert-${type}`;
  el.innerHTML = msg;
  el.classList.remove("hidden");
}

function toast(msg, type = "success") {
  const container = $("toastContainer");
  if (!container) return;
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.innerHTML = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* ── THUMBNAIL PREVIEW ───────────────────────────────────── */
async function handleThumbnailPreview(e) {
  const file = e.target.files[0];
  const preview = $("thumbnailPreview");
  if (!file || !preview) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    preview.innerHTML = `<img src="${ev.target.result}" />`;
    preview.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

/* ── UPLOAD ─────────────────────────────────────────────── */
async function uploadThumbnail(file, projectId) {
  if (!file) return null;

  const fileName = `${projectId || Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, "")}`;
  const storageRef = ref(storage, `thumbnails/${fileName}`);
  const uploadTask = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      "state_changed",
      null,
      (err) => reject(err),
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(url);
      }
    );
  });
}

/* ── THEME ─────────────────────────────────────────────── */
function updateThemeIcon(theme) {
  const icon = $("themeIcon");
  if (!icon) return;
  icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

/* ── AUTH ─────────────────────────────────────────────── */
function handleAuthState(user) {
  if (user && user.email === ADMIN_EMAIL) {
    currentUser = user;
    $("adminPanel")?.classList.remove("hidden");
  } else {
    currentUser = null;
    $("adminPanel")?.classList.add("hidden");
  }
}

/* ── FIRESTORE ───────────────────────────────────────── */
function startListeners() {
  const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));

  unsubProjects = onSnapshot(q, (snap) => {
    allProjects = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  });

  unsubProfile = onSnapshot(doc(db, "profiles", "main"), (snap) => {
    if (snap.exists()) profileData = snap.data();
  });
}

/* ── CARD ─────────────────────────────────────────────── */
function buildProjectCard(p, i) {
  const card = document.createElement("div");
  card.className = "project-card";

  if (p.themeColor) {
    const rgb = hexToRgb(p.themeColor);

    card.style.setProperty("--project-color", p.themeColor);
    card.style.setProperty("--project-color-rgb", rgb);
  }

  card.innerHTML = `
    <h3>${p.name || "Untitled"}</h3>
  `;

  return card;
}

/* ── UTIL ─────────────────────────────────────────────── */
function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1],16)},${parseInt(r[2],16)},${parseInt(r[3],16)}` : "232,74,95";
}

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")   // FIXED
    .replace(/'/g, "&#039;");
}

/* ── BOOT ─────────────────────────────────────────────── */
function boot() {
  const theme = localStorage.getItem("theme") || "dark";
  document.documentElement.setAttribute("data-theme", theme);
  updateThemeIcon(theme);

  startListeners();
  onAuthStateChanged(auth, handleAuthState);
}

boot();