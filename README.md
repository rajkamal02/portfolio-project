# 🔥 Firebase Portfolio System

A production-ready personal portfolio with Firebase backend, admin panel, and real-time updates.

## ✨ Features

- 🎨 **Premium UI** — Dark/Light mode, glassmorphism, smooth animations
- 🔐 **Hidden Admin Login** — Small dot in top-right corner → login modal
- 📦 **Real-Time Projects** — Firestore `onSnapshot` for instant updates
- 👤 **Profile Management** — Update your info directly from the admin panel
- 🗂️ **Category Filtering** — Auto-generated filter buttons from project data
- 📸 **Screenshot Galleries** — Add multiple screenshots via URL
- 🚀 **Firebase Hosting** — One command deployment

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Firebase CLI: `npm install -g firebase-tools`
- A Firebase project (already configured)

### 1. Open in VS Code
```bash
code portfolio-project/
```

### 2. Login to Firebase
```bash
firebase login
```

### 3. Deploy
```bash
firebase deploy
```

### 4. Test Locally (optional)
```bash
firebase serve
```
Then open: http://localhost:5000

## 🔐 Admin Access

1. Open your deployed site
2. Click the **tiny dot** in the top-right corner of the navbar
3. Enter:
   - **Email:** rv006090@gmail.com
   - **Password:** Rajvadmin@0234
4. Admin panel slides up from the bottom

## 📂 Project Structure

```
portfolio-project/
├── public/
│   ├── index.html      ← Main HTML (single page)
│   ├── styles.css      ← All styles + dark/light theme
│   └── app.js          ← Firebase logic + UI interactions
├── docs/
│   └── PROJECT_GUIDE.md
├── firebase.json       ← Hosting + Firestore config
├── firestore.rules     ← Security rules
├── firestore.indexes.json
├── .firebaserc         ← Project alias
└── README.md
```

## 📖 Full Guide

See [`docs/PROJECT_GUIDE.md`](docs/PROJECT_GUIDE.md) for detailed setup instructions.

---

Built with ❤️ using HTML5 · CSS3 · Vanilla JS · Firebase v10
