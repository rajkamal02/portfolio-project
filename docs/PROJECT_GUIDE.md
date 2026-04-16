# 📘 PROJECT GUIDE — Firebase Portfolio System

> Complete setup, configuration, and deployment guide for the Personal Portfolio System.

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Folder Structure Explained](#folder-structure-explained)
3. [Firebase Setup](#firebase-setup)
4. [Where the Config is Used](#where-the-config-is-used)
5. [Admin System — How It Works](#admin-system--how-it-works)
6. [Database Structure](#database-structure)
7. [Firestore Security Rules](#firestore-security-rules)
8. [Local Development](#local-development)
9. [Deployment Steps](#deployment-steps)
10. [Customization Guide](#customization-guide)
11. [Troubleshooting](#troubleshooting)

---

## 🎯 Project Overview

This is a **single-admin personal portfolio system** built entirely with:

| Technology | Purpose |
|---|---|
| HTML5 | Structure — single `index.html` |
| CSS3 | Styling — dark/light theme, glassmorphism, animations |
| Vanilla JavaScript (ES Modules) | Logic — Firebase SDK, UI interactions |
| Firebase Auth (Email/Password) | Admin authentication |
| Cloud Firestore | Real-time database |
| Firebase Hosting | Static site hosting |

**No build tools required.** No npm install. No bundler. Runs directly in the browser.

---

## 📂 Folder Structure Explained

```
portfolio-project/
│
├── public/                      ← Everything Firebase Hosting serves
│   ├── index.html               ← Single HTML page with all sections + modals
│   ├── styles.css               ← Complete CSS (dark/light variables, layout, components)
│   └── app.js                   ← Firebase SDK + all JavaScript logic
│
├── docs/
│   └── PROJECT_GUIDE.md         ← This file
│
├── firebase.json                ← Firebase CLI config (hosting + firestore)
├── firestore.rules              ← Database security rules
├── firestore.indexes.json       ← Firestore composite indexes
├── .firebaserc                  ← Links CLI to your Firebase project
└── README.md                    ← Quick start guide
```

### Why single-file approach?

- **No build step** — browser loads files directly
- **Zero dependencies** — Firebase SDK loaded from CDN
- **Easy to understand** — everything in one place
- **Instant deployment** — just `firebase deploy`

---

## 🔥 Firebase Setup

### Step 1 — Firebase Console

Your Firebase project is already created:
- **Project ID:** `portfolio-project-a31be`
- **Auth Domain:** `portfolio-project-a31be.firebaseapp.com`

### Step 2 — Enable Authentication

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select project **portfolio-project-a31be**
3. Go to **Authentication → Sign-in method**
4. Enable **Email/Password**
5. Go to **Authentication → Users**
6. Click **Add user**
   - Email: `rv006090@gmail.com`
   - Password: `Rajvadmin@0234`

### Step 3 — Enable Firestore

1. In Firebase Console → **Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode**
4. Select your preferred region (e.g., `asia-south1` for India)
5. Click **Done**

### Step 4 — Install Firebase CLI

```bash
npm install -g firebase-tools
```

### Step 5 — Login

```bash
firebase login
```

This opens a browser window — sign in with your Google account that owns the Firebase project.

---

## 🔧 Where the Config is Used

The Firebase config is in `public/app.js` at the very top:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyAjAviISf4iZeVEtpDrQh2YMYgnbvot6nQ",
  authDomain: "portfolio-project-a31be.firebaseapp.com",
  projectId: "portfolio-project-a31be",
  storageBucket: "portfolio-project-a31be.firebasestorage.app",
  messagingSenderId: "682258323105",
  appId: "1:682258323105:web:0b5984ac11280ef8aa02e0",
  measurementId: "G-W0PRKR2K6P"
};
```

This config is **public** — it's safe to include in client-side code. Access control is enforced by **Firestore Security Rules**, not by hiding the config.

The Firebase SDK is loaded via CDN (no install needed):
```javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
```

---

## 🔐 Admin System — How It Works

### Login Flow

```
User sees: normal portfolio page
           ↓
     Tiny dot (top-right corner, invisible until hover)
           ↓
     Click dot → Login modal opens
           ↓
     Enter email + password
           ↓
     Firebase Auth validates credentials
           ↓
     If email == "rv006090@gmail.com" → Admin panel slides up
     If wrong email/password → Error shown in modal
```

### Admin Panel Features

The admin panel appears as a **persistent bottom drawer** when logged in:

| Button | Action |
|---|---|
| ✏️ Edit Profile | Opens modal to edit name, bio, email, phone, LinkedIn, GitHub |
| ➕ Add Project | Opens form to create a new project |
| 🗑️ Delete | Confirms then permanently deletes a project |
| ✏️ Edit (per row) | Opens pre-filled form to edit that project |
| 🚪 Logout | Signs out, hides admin panel |

### Security

- Only `rv006090@gmail.com` can log in (checked both client-side AND in Firestore rules)
- If any other email logs in (e.g., via direct API call), Firestore rules block all writes
- There is **no signup** — the admin account is created manually in Firebase Console
- Auth token is stored in IndexedDB by Firebase SDK — persists across browser refreshes

---

## 🗄️ Database Structure

### Collection: `projects`

Each document has these fields:

| Field | Type | Description |
|---|---|---|
| `name` | string | Project name |
| `category` | string | e.g., "Web", "Mobile", "AI" |
| `description` | string | Full description |
| `github` | string | GitHub repo URL |
| `live` | string | Live demo URL |
| `tags` | array of strings | Tech tags e.g., ["React", "Firebase"] |
| `screenshots` | array of strings | Image URLs for gallery |
| `createdAt` | timestamp | Set by `serverTimestamp()` on create |

### Collection: `profiles` → Document: `main`

| Field | Type | Description |
|---|---|---|
| `name` | string | Your display name |
| `email` | string | Contact email |
| `phone` | string | Contact phone |
| `linkedin` | string | Full LinkedIn URL |
| `github` | string | Full GitHub profile URL |
| `bio` | string | Short bio shown on portfolio |

---

## 🛡️ Firestore Security Rules

File: `firestore.rules`

```
// Projects — anyone can read, only admin can write
match /projects/{projectId} {
  allow read: if true;
  allow create, update, delete: if
    request.auth != null &&
    request.auth.token.email == "rv006090@gmail.com";
}

// Profiles — anyone can read, only admin can write
match /profiles/{profileId} {
  allow read: if true;
  allow create, update, delete: if
    request.auth != null &&
    request.auth.token.email == "rv006090@gmail.com";
}
```

These rules are deployed automatically with `firebase deploy`.

---

## 💻 Local Development

### Option 1: Firebase Serve (Recommended)

```bash
# In the project root
firebase serve
```

Opens at: `http://localhost:5000`

This serves from the `public/` folder with full Firebase Hosting features.

### Option 2: VS Code Live Server

1. Install the **Live Server** extension in VS Code
2. Right-click `public/index.html` → **Open with Live Server**
3. Note: Firebase Auth may show a warning about unauthorized domain — add `localhost` to Firebase Console → Authentication → Settings → Authorized domains

### Option 3: Python Simple Server

```bash
cd public/
python3 -m http.server 8080
```

Opens at: `http://localhost:8080`

---

## 🚀 Deployment Steps

### Full Deploy (Hosting + Firestore Rules)

```bash
firebase deploy
```

This deploys:
- `public/` folder → Firebase Hosting
- `firestore.rules` → Firestore security rules
- `firestore.indexes.json` → Firestore indexes

### Deploy Only Hosting

```bash
firebase deploy --only hosting
```

### Deploy Only Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### After Deployment

Your site is live at:
- `https://portfolio-project-a31be.web.app`
- `https://portfolio-project-a31be.firebaseapp.com`

You can add a **custom domain** in Firebase Console → Hosting → Add custom domain.

---

## 🎨 Customization Guide

### Change the Accent Color

In `styles.css`, update the `:root` variables:
```css
--accent: #e84a5f;     /* Primary accent (default: red-pink) */
--accent-2: #f5a623;   /* Secondary accent (default: amber) */
--accent-grad: linear-gradient(135deg, #e84a5f, #f5a623);
```

### Change Fonts

In `index.html`, replace the Google Fonts link. Then in `styles.css`:
```css
font-family: 'YourFont', sans-serif;     /* body */
font-family: 'YourDisplayFont', sans-serif;  /* headings */
```

### Add Your Profile Data

1. Login as admin
2. Click **Edit Profile** in the admin panel
3. Fill in your name, bio, email, LinkedIn, GitHub
4. Click **Save Profile**

Profile data is stored in Firestore and loads instantly via real-time listener.

### Add Your First Project

1. Login as admin
2. Click **Add Project**
3. Fill in all fields
4. For screenshots, paste image URLs (one per line)
   - Use Imgur, Cloudinary, or any image hosting service
5. Click **Save Project**

---

## 🔧 Troubleshooting

### "Permission Denied" when adding projects

**Cause:** Firestore rules not deployed, or you're not logged in as admin.

**Fix:**
```bash
firebase deploy --only firestore:rules
```

### Login fails with "invalid-credential"

**Cause:** Admin user doesn't exist in Firebase Auth.

**Fix:** Go to Firebase Console → Authentication → Users → Add user
- Email: `rv006090@gmail.com`
- Password: `Rajvadmin@0234`

### Projects don't load

**Cause:** Firestore not enabled, or wrong project ID.

**Fix:**
1. Enable Firestore in Firebase Console
2. Check `.firebaserc` has the correct project ID
3. Check `app.js` has the correct `projectId`

### "Module not found" or CORS errors

**Cause:** Opening `index.html` directly as a file (file:// protocol).

**Fix:** Use `firebase serve` or a local server. Firebase SDK ES Modules require HTTP/HTTPS.

### Admin panel visible to public users after logout

**Cause:** `onAuthStateChanged` not working.

**Fix:** Clear browser cache and localStorage. The auth state is managed by Firebase SDK automatically.

### Deployment fails

**Cause:** Not logged in to Firebase CLI.

**Fix:**
```bash
firebase logout
firebase login
firebase deploy
```

---

## 📞 Support

If you encounter issues:
1. Check the browser console (F12) for error messages
2. Check Firebase Console → Firestore → Usage for quota issues
3. Check Firebase Console → Authentication → Users to ensure admin exists

---

*Last updated: 2025 · Firebase Portfolio System v1.0*
