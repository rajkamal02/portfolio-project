/**
 * ═══════════════════════════════════════════════════════════════
 *  PORTFOLIO APP — Firebase v10 Modular SDK  |  100% Complete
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
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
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

/* ──────────────────────────────────────────────────────────────
   FIREBASE CONFIG
────────────────────────────────────────────────────────────── */
const firebaseConfig = {
  apiKey: "AIzaSyAjAviISf4iZeVEtpDrQh2YMYgnbvot6nQ",
  authDomain: "portfolio-project-a31be.firebaseapp.com",
  projectId: "portfolio-project-a31be",
  storageBucket: "portfolio-project-a31be.appspot.com",
  messagingSenderId: "682258323105",
  appId: "1:682258323105:web:0b5984ac11280ef8aa02e0",
  measurementId: "G-W0PRKR2K6P"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth       = getAuth(firebaseApp);
const db         = getFirestore(firebaseApp);
const storage    = getStorage(firebaseApp);

/* ──────────────────────────────────────────────────────────────
   APP STATE
────────────────────────────────────────────────────────────── */
const ADMIN_EMAIL   = "rv006090@gmail.com";
let currentUser     = null;
let allProjects     = [];
let activeCategory  = "all";
let projectToDelete = null;
let editingId       = null;
let profileData     = {};
let unsubProjects   = null;
let unsubProfile    = null;

/* ──────────────────────────────────────────────────────────────
   DOM HELPERS
────────────────────────────────────────────────────────────── */
const $  = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);

function escHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function getInitials(name) {
  if (!name) return "?";
  const words = name.trim().split(/\\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map(w => w[0].toUpperCase()).join('');
  return initials || "?";
}

function getProjectThumb(p) {
  const color = p.color || "#e84a5f";
  const initials = getInitials(p.name);
  const thumbUrl = p.thumbnail || "";
  
  // Skip Firebase Storage URLs, use valid Cloudinary only
  if (thumbUrl && !thumbUrl.includes('firebasestorage.googleapis.com')) {
    return `<img src="${escHtml(thumbUrl)}" loading="lazy" alt="${escHtml(p.name)}" 
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"/> 
            <div class="thumb-fallback" style="display:none;">
              <svg viewBox="0 0 100 70" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="70" rx="8" :fill="color"/>
                <text x="50" y="40" text-anchor="middle" font-size="24" font-weight="bold" fill="white">${initials}</text>
              </svg>
            </div>`;
  }
  
  // SVG placeholder
  return `<div class="card-thumb-placeholder">
    <svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${escHtml(color)}" />
          <stop offset="60%" stop-color="${escHtml(color)}" stop-opacity="0.8" />
          <stop offset="100%" stop-color="${escHtml(darkenColor(color, 20))}" />
        </linearGradient>
      </defs>
      <rect width="120" height="80" rx="12" fill="url(#g1)" />
      <text x="60" y="48" text-anchor="middle" dy=".3em" font-size="28" font-weight="700" font-family="'Syne', sans-serif" fill="white" stroke="rgba(255,255,255,0.2)" stroke-width="1">${escHtml(initials)}</text>
    </svg>
  </div>`;
}

function darkenColor(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) - amt;
  const G = (num >> 8 & 0x00FF) - amt;
  const B = (num & 0x0000FF) - amt;
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
}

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

function showAlert(id, msg, type = "error") {
  const el = $(id);
  if (!el) return;
  el.className = `alert alert-${type}`;
  el.innerHTML = msg;
  el.classList.remove("hidden");
}

function hideAlert(id) {
  const el = $(id);
  if (el) el.classList.add("hidden");
}

function setLoading(btnId, spinnerId, textId, loading, text = "") {
  const btn     = $(btnId);
  const spinner = $(spinnerId);
  const label   = $(textId);
  if (!btn) return;
  btn.disabled = loading;
  spinner?.classList.toggle("hidden", !loading);
  if (label && text) label.textContent = text;
}

function toast(msg, type = "success") {
  const container = $("toastContainer");
  if (!container) return;
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fa-solid fa-${type === 'success' ? 'check' : 'circle-xmark'}"></i> ${msg}`;
  container.appendChild(t);
  setTimeout(() => t.classList.add("fade-out"), 3000);
  setTimeout(() => t.remove(), 3500);
}

function hideLoader() {
  const loader = $("loader");
  if (!loader) return;
  loader.classList.add("hide");
  setTimeout(() => loader.remove(), 600);
}

/* ──────────────────────────────────────────────────────────────
   THEME
────────────────────────────────────────────────────────────── */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const icon = $("themeIcon");
  if (icon) icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  localStorage.setItem("theme", theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

/* ──────────────────────────────────────────────────────────────
   FILE HELPERS
────────────────────────────────────────────────────────────── */
function validateFile(file) {
  if (!file) return { valid: false, error: "No file selected" };
  if (!file.type.startsWith("image/")) return { valid: false, error: "Only image files are allowed" };
  if (file.size > 5 * 1024 * 1024) return { valid: false, error: "File too large — max 5 MB" };
  return { valid: true };
}

function handleThumbnailPreview(e) {
  const file    = e.target.files[0];
  const preview = $("thumbnailPreview");
  if (!file || !preview) return;
  const reader  = new FileReader();
  reader.onload = ev => {
    preview.innerHTML = `<img src="${ev.target.result}" alt="Preview" style="max-height:160px;border-radius:8px;" />`;
    preview.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

async function uploadThumbnail(file, projectId) {
  const check = validateFile(file);
  if (!check.valid) { toast(check.error, "error"); return null; }

  const safeName   = file.name.replace(/[^a-zA-Z0-9._-]/g, "");
  const fileName   = `${projectId}_${Date.now()}_${safeName}`;
  const storageRef = ref(storage, `thumbnails/${fileName}`);
  const task       = uploadBytesResumable(storageRef, file);

  // Show progress bar
  const wrap = $("uploadProgress");
  const bar  = $("progressBar");
  wrap?.classList.remove("hidden");

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      snap => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        if (bar) bar.style.width = pct + "%";
      },
      err => {
        wrap?.classList.add("hidden");
        reject(err);
      },
      async () => {
        wrap?.classList.add("hidden");
        if (bar) bar.style.width = "0%";
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}

/* ──────────────────────────────────────────────────────────────
   AUTH
────────────────────────────────────────────────────────────── */
async function handleLogin() {
  const email    = $("loginEmail")?.value?.trim();
  const password = $("loginPassword")?.value;
  if (!email || !password) { showAlert("loginError", "Please fill in all fields"); return; }

  hideAlert("loginError");
  setLoading("loginBtn", "loginSpinner", "loginBtnText", true, "Logging in…");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    hideModal("loginModal");
    toast("Logged in as admin ✓");
  } catch (e) {
    const msg = e.code === "auth/invalid-credential" || e.code === "auth/wrong-password"
      ? "Wrong email or password."
      : "Login failed. Try again.";
    showAlert("loginError", msg);
  } finally {
    setLoading("loginBtn", "loginSpinner", "loginBtnText", false, "Login");
  }
}

async function handleLogout() {
  await signOut(auth);
  toast("Logged out", "info");
}

/* ──────────────────────────────────────────────────────────────
   AUTH STATE CHANGE
────────────────────────────────────────────────────────────── */
function onAuthChange(user) {
  if (user && user.email === ADMIN_EMAIL) {
    currentUser = user;
    $("adminPanel")?.classList.remove("hidden");
    $("adminDot")?.classList.add("active");
  } else {
    currentUser = null;
    $("adminPanel")?.classList.add("hidden");
    $("adminDot")?.classList.remove("active");
  }
}

/* ──────────────────────────────────────────────────────────────
   PROFILE
────────────────────────────────────────────────────────────── */
function renderProfile(data) {
  profileData = data || {};
  const name     = data?.name     || "Rajkamal";
  const bio      = data?.bio      || "Full-stack developer crafting elegant digital experiences.";
  const email    = data?.email    || "";
  const phone    = data?.phone    || "";
  const linkedin = data?.linkedin || "#";
  const github   = data?.github   || "#";

  // Hero
  const heroName = $("heroName");
  if (heroName) heroName.innerHTML = `Hello, I'm <span class="gradient-text">${escHtml(name)}</span>`;
  const heroBio = $("heroBio");
  if (heroBio) heroBio.textContent = bio;

  // About section
  const profileName = $("profileName");
  if (profileName) profileName.textContent = name;
  const profileBio = $("profileBio");
  if (profileBio) profileBio.textContent = bio;

  // Email
  const pEmail = $("profileEmail");
  if (pEmail) { pEmail.href = email ? `mailto:${email}` : "#"; pEmail.textContent = email || "—"; }

  // Phone
  const pPhone = $("profilePhone");
  if (pPhone) pPhone.textContent = phone || "—";

  // Social links
  const pLinkedin = $("profileLinkedin");
  if (pLinkedin) pLinkedin.href = linkedin;
  const pGithub = $("profileGithub");
  if (pGithub) pGithub.href = github;

  // Contact section
  const cEmail = $("contactEmail");
  if (cEmail) cEmail.href = email ? `mailto:${email}` : "#";
  const cLinkedin = $("contactLinkedin");
  if (cLinkedin) cLinkedin.href = linkedin;
  const cGithub = $("contactGithub");
  if (cGithub) cGithub.href = github;
}

function openProfileModal() {
  $("pmeName").value    = profileData.name     || "";
  $("pmeEmail").value   = profileData.email    || "";
  $("pmePhone").value   = profileData.phone    || "";
  $("pmeLinkedin").value= profileData.linkedin || "";
  $("pmeGithub").value  = profileData.github   || "";
  $("pmeBio").value     = profileData.bio      || "";
  hideAlert("pmeError");
  hideAlert("pmeSuccess");
  showModal("profileModal");
}

async function saveProfile() {
  if (!currentUser) return;
  const name = $("pmeName")?.value?.trim();
  if (!name) { showAlert("pmeError", "Name is required"); return; }

  setLoading("pmeSave", "pmeSpinner", "pmeSaveText", true, "Saving…");
  hideAlert("pmeError");

  const data = {
    name,
    email:    $("pmeEmail")?.value?.trim()    || "",
    phone:    $("pmePhone")?.value?.trim()    || "",
    linkedin: $("pmeLinkedin")?.value?.trim() || "",
    github:   $("pmeGithub")?.value?.trim()   || "",
    bio:      $("pmeBio")?.value?.trim()      || "",
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "profile", "main"), data);
    showAlert("pmeSuccess", "Profile saved ✓", "success");
    toast("Profile updated ✓");
    setTimeout(() => hideModal("profileModal"), 1000);
  } catch (e) {
    showAlert("pmeError", "Save failed: " + e.message);
  } finally {
    setLoading("pmeSave", "pmeSpinner", "pmeSaveText", false, "Save Profile");
  }
}

function subscribeProfile() {
  if (unsubProfile) unsubProfile();
  unsubProfile = onSnapshot(doc(db, "profile", "main"), snap => {
    renderProfile(snap.exists() ? snap.data() : {});
  });
}

/* ──────────────────────────────────────────────────────────────
   PROJECTS — RENDER
────────────────────────────────────────────────────────────── */
function buildFilterBar() {
  const cats = ["all", ...new Set(allProjects.map(p => p.category).filter(Boolean))];
  const bar  = $("filterBar");
  if (!bar) return;
  bar.innerHTML = cats.map(c =>
    `<button class="filter-btn ${c === activeCategory ? "active" : ""}" data-cat="${escHtml(c)}">
       ${c === "all" ? "All" : escHtml(c)}
     </button>`
  ).join("");
  bar.querySelectorAll(".filter-btn").forEach(btn =>
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      buildFilterBar();
      renderGrid();
    })
  );
}

function renderGrid() {
  const grid  = $("projectsGrid");
  const empty = $("projectsEmpty");
  if (!grid) return;

  const filtered = activeCategory === "all"
    ? allProjects
    : allProjects.filter(p => p.category === activeCategory);

  // Update stats count
  const stat = $("statProjects");
  if (stat) stat.textContent = allProjects.length;

  if (!filtered.length) {
    if (empty) { empty.classList.remove("hidden"); }
    // Remove old cards
    grid.querySelectorAll(".project-card").forEach(c => c.remove());
    return;
  }
  if (empty) empty.classList.add("hidden");

  // Remove old cards
  grid.querySelectorAll(".project-card").forEach(c => c.remove());

  filtered.forEach(p => {
    const card = document.createElement("div");
    card.className = "project-card glass-card";
    card.dataset.id = p.id;

    const color   = p.color || "#e84a5f";
    const thumb = getProjectThumb(p);

    const tags = (p.tags || []).slice(0, 4).map(t =>
      `<span class="tag-chip">${escHtml(t)}</span>`
    ).join("");

    card.style.setProperty("--card-accent", color);
    card.innerHTML = `
      <div class="card-thumb">${thumb}</div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-cat">${escHtml(p.category || "Other")}</span>
        </div>
        <h3 class="card-name">${escHtml(p.name)}</h3>
        <p class="card-desc">${escHtml((p.description || "").substring(0, 120))}${(p.description || "").length > 120 ? "…" : ""}</p>
        <div class="card-tags">${tags}</div>
        <div class="card-footer">
          <button class="btn btn-sm btn-ghost card-detail-btn" data-id="${p.id}">
            View Details <i class="fa-solid fa-arrow-right"></i>
          </button>
          ${currentUser ? `
          <div class="card-admin-btns">
            <button class="btn btn-sm btn-accent card-edit-btn" data-id="${p.id}" title="Edit">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-sm btn-danger card-del-btn" data-id="${p.id}" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>` : ""}
        </div>
      </div>`;

    card.querySelector(".card-detail-btn")?.addEventListener("click", () => openProjectDetail(p.id));
    card.querySelector(".card-edit-btn")?.addEventListener("click",   () => openProjectForm(p.id));
    card.querySelector(".card-del-btn")?.addEventListener("click",    () => confirmDelete(p.id));

    grid.appendChild(card);
  });
}

function renderAdminTable() {
  const tbody = $("adminTableBody");
  if (!tbody) return;

  if (!allProjects.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-empty">No projects yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = allProjects.map(p => `
    <tr>
      <td>${escHtml(p.name)}</td>
      <td>${escHtml(p.category || "—")}</td>
      <td>${(p.tags || []).map(t => `<span class="tag-chip">${escHtml(t)}</span>`).join(" ")}</td>
      <td>
        ${p.github ? `<a href="${escHtml(p.github)}" target="_blank" rel="noopener" class="table-link"><i class="fa-brands fa-github"></i></a>` : ""}
        ${p.liveUrl ? `<a href="${escHtml(p.liveUrl)}" target="_blank" rel="noopener" class="table-link"><i class="fa-solid fa-up-right-from-square"></i></a>` : ""}
      </td>
      <td>
        <button class="btn btn-sm btn-accent" onclick="window._editProject('${p.id}')">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="window._deleteProject('${p.id}')">
          <i class="fa-solid fa-trash"></i>
        </button>
      </td>
    </tr>`
  ).join("");
}

// Global helpers for inline onclick in table (safe, own app only)
window._editProject   = id => openProjectForm(id);
window._deleteProject = id => confirmDelete(id);

/* ──────────────────────────────────────────────────────────────
   PROJECTS — SUBSCRIBE
────────────────────────────────────────────────────────────── */
function subscribeProjects() {
  if (unsubProjects) unsubProjects();
  const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));
  unsubProjects = onSnapshot(q, snap => {
    allProjects = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    buildFilterBar();
    renderGrid();
    renderAdminTable();
  }, err => {
    console.error("Projects listener error:", err);
  });
}

/* ──────────────────────────────────────────────────────────────
   PROJECT DETAIL MODAL
────────────────────────────────────────────────────────────── */
function openProjectDetail(id) {
  const p = allProjects.find(x => x.id === id);
  if (!p) return;

  $("pmName").textContent     = p.name || "Project";
  $("pmCategory").textContent = p.category || "";
  $("pmDesc").textContent     = p.description || "";

  // Screenshots / thumbnail
  const screenshots = $("pmScreenshots");
  if (screenshots) {
    screenshots.innerHTML = p.thumbnail
      ? `<img src="${escHtml(p.thumbnail)}" alt="${escHtml(p.name)}" style="width:100%;border-radius:12px;max-height:300px;object-fit:cover;" />`
      : "";
  }

  // Tags
  const tagsEl = $("pmTags");
  if (tagsEl) {
    tagsEl.innerHTML = (p.tags || []).map(t => `<span class="tag-chip">${escHtml(t)}</span>`).join(" ");
  }

  // Links
  const ghLink = $("pmGithub");
  if (ghLink) {
    ghLink.href = p.github || "#";
    p.github ? ghLink.classList.remove("hidden") : ghLink.classList.add("hidden");
  }
  const liveLink = $("pmLive");
  if (liveLink) {
    liveLink.href = p.liveUrl || "#";
    p.liveUrl ? liveLink.classList.remove("hidden") : liveLink.classList.add("hidden");
  }

  showModal("projectModal");
}

/* ──────────────────────────────────────────────────────────────
   PROJECT FORM — ADD / EDIT
────────────────────────────────────────────────────────────── */
function openProjectForm(id = null) {
  editingId = id;
  hideAlert("pfmError");
  hideAlert("pfmSuccess");
  $("thumbnailPreview")?.classList.add("hidden");
  $("uploadProgress")?.classList.add("hidden");

  if (id) {
    const p = allProjects.find(x => x.id === id);
    if (!p) return;
    $("pfmTitle").textContent   = "Edit Project";
    $("pfmSaveText").textContent = "Update Project";
    $("pfmId").value            = id;
    $("pfmName").value          = p.name          || "";
    $("pfmCategory").value      = p.category      || "";
    $("pfmDesc").value          = p.description   || "";
    $("pfmGithub").value        = p.github        || "";
    $("pfmLive").value          = p.liveUrl       || "";
    $("pfmTags").value          = (p.tags || []).join(", ");
    $("pfmColor").value         = p.color         || "#e84a5f";
    if (p.thumbnail && $("thumbnailPreview")) {
      $("thumbnailPreview").innerHTML = `<img src="${escHtml(p.thumbnail)}" alt="Current thumbnail" style="max-height:120px;border-radius:8px;" />`;
      $("thumbnailPreview").classList.remove("hidden");
    }
  } else {
    $("pfmTitle").textContent   = "Add Project";
    $("pfmSaveText").textContent = "Save Project";
    $("pfmId").value            = "";
    $("pfmName").value          = "";
    $("pfmCategory").value      = "";
    $("pfmDesc").value          = "";
    $("pfmGithub").value        = "";
    $("pfmLive").value          = "";
    $("pfmTags").value          = "";
    $("pfmColor").value         = "#e84a5f";
    if ($("pfmThumbnail")) $("pfmThumbnail").value = "";
  }

  showModal("projectFormModal");
}

async function saveProject() {
  if (!currentUser) return;

  const name     = $("pfmName")?.value?.trim();
  const category = $("pfmCategory")?.value?.trim();
  const desc     = $("pfmDesc")?.value?.trim();

  if (!name)     { showAlert("pfmError", "Project name is required");    return; }
  if (!category) { showAlert("pfmError", "Category is required");        return; }
  if (!desc)     { showAlert("pfmError", "Description is required");     return; }

  hideAlert("pfmError");
  setLoading("pfmSave", "pfmSpinner", "pfmSaveText", true, editingId ? "Updating…" : "Saving…");

  try {
    const file    = $("pfmThumbnail")?.files[0];
    const tagsRaw = $("pfmTags")?.value || "";
    const tags    = tagsRaw.split(",").map(t => t.trim()).filter(Boolean);
    const color   = $("pfmColor")?.value || "#e84a5f";
    const github  = $("pfmGithub")?.value?.trim() || "";
    const liveUrl = $("pfmLive")?.value?.trim()   || "";

    let thumbnailUrl = "";

    // If editing, keep old thumbnail unless a new one is picked
    if (editingId) {
      const old = allProjects.find(x => x.id === editingId);
      thumbnailUrl = old?.thumbnail || "";
    }

    if (file) {
      const uploadId   = editingId || "new_" + Date.now();
      const uploadedUrl = await uploadThumbnail(file, uploadId);
      if (uploadedUrl) thumbnailUrl = uploadedUrl;
    }

    const data = {
      name, category, description: desc,
      github, liveUrl, tags, color,
      thumbnail: thumbnailUrl,
      updatedAt: serverTimestamp()
    };

    if (editingId) {
      await updateDoc(doc(db, "projects", editingId), data);
      toast("Project updated ✓");
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "projects"), data);
      toast("Project added ✓");
    }

    showAlert("pfmSuccess", editingId ? "Updated successfully!" : "Project saved!", "success");
    setTimeout(() => hideModal("projectFormModal"), 900);

  } catch (e) {
    showAlert("pfmError", "Error: " + e.message);
  } finally {
    setLoading("pfmSave", "pfmSpinner", "pfmSaveText", false,
      editingId ? "Update Project" : "Save Project");
  }
}

/* ──────────────────────────────────────────────────────────────
   DELETE
────────────────────────────────────────────────────────────── */
function confirmDelete(id) {
  projectToDelete = id;
  const p = allProjects.find(x => x.id === id);
  const nameEl = $("deleteProjectName");
  if (nameEl) nameEl.textContent = p?.name || "this project";
  showModal("deleteModal");
}

async function deleteProject() {
  if (!projectToDelete || !currentUser) return;
  setLoading("deleteConfirmBtn", "deleteSpinner", "deleteConfirmText", true, "Deleting…");
  try {
    await deleteDoc(doc(db, "projects", projectToDelete));
    hideModal("deleteModal");
    toast("Project deleted", "info");
  } catch (e) {
    toast("Delete failed: " + e.message, "error");
  } finally {
    setLoading("deleteConfirmBtn", "deleteSpinner", "deleteConfirmText", false, "Delete");
    projectToDelete = null;
  }
}

/* ──────────────────────────────────────────────────────────────
   NAVBAR SCROLL EFFECT
────────────────────────────────────────────────────────────── */
function initNavbar() {
  const navbar = $("navbar");
  if (!navbar) return;
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 50);
  }, { passive: true });
}

/* ──────────────────────────────────────────────────────────────
   FOOTER YEAR
────────────────────────────────────────────────────────────── */
function setFooterYear() {
  const el = $("footerYear");
  if (el) el.textContent = new Date().getFullYear();
}

/* ──────────────────────────────────────────────────────────────
   SMOOTH SCROLL
────────────────────────────────────────────────────────────── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener("click", e => {
      const target = document.querySelector(a.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}

/* ──────────────────────────────────────────────────────────────
   ALL EVENT LISTENERS
────────────────────────────────────────────────────────────── */
function bindEvents() {

  // ── Admin dot → show login
  $("adminDot")?.addEventListener("click", () => {
    if (currentUser) return; // already logged in
    hideAlert("loginError");
    $("loginEmail").value    = "";
    $("loginPassword").value = "";
    showModal("loginModal");
  });

  // ── Theme toggle
  $("themeToggle")?.addEventListener("click", toggleTheme);

  // ── Login form
  $("loginBtn")?.addEventListener("click", handleLogin);
  $("loginPassword")?.addEventListener("keydown", e => { if (e.key === "Enter") handleLogin(); });
  $("loginClose")?.addEventListener("click", () => hideModal("loginModal"));

  // ── Password eye toggle
  $("eyeToggle")?.addEventListener("click", () => {
    const input = $("loginPassword");
    const icon  = $("eyeIcon");
    if (!input) return;
    const isPass = input.type === "password";
    input.type   = isPass ? "text" : "password";
    if (icon) icon.className = isPass ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
  });

  // ── Logout
  $("logoutBtn")?.addEventListener("click", handleLogout);

  // ── Add project
  $("addProjectBtn")?.addEventListener("click", () => openProjectForm());

  // ── Project form save / cancel / close
  $("pfmSave")?.addEventListener("click",   saveProject);
  $("pfmCancel")?.addEventListener("click", () => hideModal("projectFormModal"));
  $("pfmClose")?.addEventListener("click",  () => hideModal("projectFormModal"));

  // ── Thumbnail preview
  $("pfmThumbnail")?.addEventListener("change", handleThumbnailPreview);

  // ── Project detail close
  $("projectModalClose")?.addEventListener("click", () => hideModal("projectModal"));

  // ── Edit profile
  $("editProfileBtn")?.addEventListener("click", openProfileModal);
  $("pmeSave")?.addEventListener("click",         saveProfile);
  $("pmeCancel")?.addEventListener("click",        () => hideModal("profileModal"));
  $("profileModalClose")?.addEventListener("click",() => hideModal("profileModal"));

  // ── Delete confirm / cancel
  $("deleteConfirmBtn")?.addEventListener("click",  deleteProject);
  $("deleteCancelBtn")?.addEventListener("click",   () => hideModal("deleteModal"));
  $("deleteModalClose")?.addEventListener("click",  () => hideModal("deleteModal"));

  // ── Close modals by clicking backdrop
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", e => {
      if (e.target === overlay) {
        overlay.classList.remove("open");
        document.body.style.overflow = "";
      }
    });
  });

  // ── ESC key closes any open modal
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.open").forEach(m => {
        m.classList.remove("open");
        document.body.style.overflow = "";
      });
    }
  });
}

/* ──────────────────────────────────────────────────────────────
   INIT
────────────────────────────────────────────────────────────── */
function initApp() {
  // Apply saved theme
  const saved = localStorage.getItem("theme") || "dark";
  applyTheme(saved);

  setFooterYear();
  initNavbar();
  initSmoothScroll();
  bindEvents();

  // Firebase listeners
  onAuthStateChanged(auth, user => {
    onAuthChange(user);
    renderGrid();       // re-render to show/hide admin buttons
    renderAdminTable();
  });

  subscribeProfile();
  subscribeProjects();

  // Hide loader after short delay
  setTimeout(hideLoader, 800);
}

document.addEventListener("DOMContentLoaded", initApp);
