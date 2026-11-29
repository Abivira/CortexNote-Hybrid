# CortexNote Hybrid - Intelligent Knowledge Workspace

> Privacy-first, offline-ready research and note-taking powered by Firebase AI Logic Hybrid Inference.

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Firebase](https://img.shields.io/badge/Firebase-AI%20Logic-orange.svg)](https://firebase.google.com)
[![Gemini](https://img.shields.io/badge/AI-Gemini%20Nano%20%2B%20Cloud-blueviolet.svg)](https://deepmind.google/technologies/gemini/)
[![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-green.svg)](https://web.dev/progressive-web-apps/)

---

## 💡 Executive Summary & Honest Privacy Architecture

Modern researchers, clinicians, attorneys, and engineers capture sensitive thoughts, confidential meeting notes, and proprietary drafts daily. Sending every draft keystroke to cloud LLMs introduces network latency, burns expensive cloud tokens, and exposes private data to unnecessary transmission.

**CortexNote Hybrid** separates three distinct dimensions truthfully:
1. **Where AI Inference Runs:** Client silicon via Chrome Built-in AI (Gemini Nano) or Google Cloud Gemini 2.0 via Firebase AI Logic.
2. **Where Notes Are Stored:** Browser local storage (`localStorage`/IndexedDB) or Cloud Firestore under authenticated user security rules.
3. **Network Egress Boundaries:** Governed strictly by user-chosen Privacy Modes.

### Three Explicit Privacy Modes:
* **Local only:** Local-only storage and inference mode. Firestore network communication is disabled (`disableNetwork`), writes persist strictly to browser local storage (IndexedDB / `localStorage`), and cloud AI endpoints are hard-blocked. Only on-device Gemini Nano is permitted. No note content is transmitted to Cloud Firestore or cloud AI endpoints. Note that standard page-load infrastructure requests (such as Firebase Auth anonymous handshake, installations, and Remote Config fetch) occur on initial page load before any privacy mode is toggled, but raw note text, titles, and generated summaries remain strictly on-device.
* **On-device AI:** Inference runs strictly on local silicon (Gemini Nano). Never calls cloud AI. Note content synchronizes to Cloud Firestore under user authentication rules.
* **Auto (On-Device First, Cloud Fallback):** Short notes distill on-device. When cloud inference is required (character limit exceeded, multi-note synthesis, or local model unavailable), a **Pre-Send Confirmation Notice** informs the user before any note text leaves the device.

---

## 🏛️ End-to-End Hybrid Architecture

```
                    +------------------------------------+
                    |    User Note / Multi-Source Query  |
                    +-----------------+------------------+
                                      |
                                      v
                    +------------------------------------+
                    |    Privacy Mode & Routing Engine   |
                    | (Local-only | On-device AI | Auto) |
                    +-----------------+------------------+
                                      |
               +----------------------+----------------------+
               |                                             |
   (Local Model Available)                      (Cloud Inference Required)
               |                                             |
               v                                             v
+-------------------------------+             +-------------------------------+
|      ON-DEVICE SILICON        |             |        CLOUD INFERENCE        |
|  Gemini Nano via Web Platform |             |    Gemini 2.0 via AI Logic    |
|   - Zero cloud token cost     |             |   - High-context reasoning    |
|   - Real measured TTFT        |             |   - Pre-send user notice      |
|   - Fully offline capable     |             |   - Firebase App Check auth   |
+---------------+---------------+             +---------------+---------------+
                |                                             |
                +----------------------+----------------------+
                                       |
                                       v
                    +------------------------------------+
                    | Storage (Local Only OR Firestore)  |
                    |   - Local only: No note egress     |
                    |   - Cloud: Per-user rules          |
                    +------------------------------------+
```

---

## 📊 Performance & Privacy Profile

| Dimension | Local-Only Mode | On-Device AI Mode | Auto Hybrid Mode |
| :--- | :--- | :--- | :--- |
| **Inference Location** | Client Silicon (Gemini Nano) | Client Silicon (Gemini Nano) | Nano First, Cloud Fallback |
| **Storage Location** | Browser Local Storage Only | Cloud Firestore + Offline Cache | Cloud Firestore + Offline Cache |
| **Network Egress (Note Data)** | **No note content egress** | Note Sync to Firestore | Note Sync + Cloud AI on Notice |
| **Offline Inference** | Available if Nano loaded | Available if Nano loaded | Local only while offline |
| **Pre-Send Notice** | N/A (Cloud Blocked) | N/A (Cloud Blocked) | Required before cloud call |
| **Latency Tracking** | Measured via `performance.now()` | Measured via `performance.now()` | Measured via `performance.now()` |

---

## 🎯 Verified Use Cases

- **Confidential Notes (Local-Only Mode):** In Local-only mode, patient vitals, diagnosis memos, and confidential M&A deal notes run strictly on client silicon with no note content leaving the browser sandbox.
- **Offline Field Operations:** Note capture, editing, and on-device summarization work with zero internet connectivity.
- **Deep Multi-Note Synthesis:** Cross-document reasoning across multiple selected research papers escalates transparently to Google Cloud Gemini with pre-send notice.

---

## 🛠️ Tech Stack & Security

- **Frontend & UI:** React 19, TypeScript, Vite, Tailwind CSS v4. Flat, high-contrast accessible design with safe Markdown rendering (`marked` + `DOMPurify`).
- **Firebase SDK (v13.4.0):**
  - `firebase/ai`: Hybrid inference backend with `InferenceMode` and `InferenceSource` tracking.
  - `firebase/firestore`: Firestore with persistent local cache and per-user security rules (`users/{uid}/notes/{id}`).
  - `firebase/auth`: Frictionless anonymous guest sign-in with fallback to local-only storage on auth error, plus Google account linking.
  - `firebase/remote-config`: Server-driven character thresholds (`maxLocalCharLimit`).
  - `firebase/app-check`: reCAPTCHA v3 provider in production; debug tokens strictly restricted to localhost dev builds.
- **On-Device AI:** Chrome Built-in AI Prompt API (`window.ai.languageModel` / Gemini Nano 4 via DirectML/WebGPU).

---

## 🚀 Quickstart & Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node 20 / 22)
- Google Chrome Desktop 139+ with Prompt API enabled (`chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`)
- A Firebase project with Firebase AI Logic and Firestore enabled

### 2. Installation
```bash
git clone https://github.com/your-username/cortexnote-hybrid.git
cd cortexnote-hybrid
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Add your Firebase configuration:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Run Locally
```bash
npm run dev
```
Open `http://localhost:5173/` in Google Chrome.

### 5. Production Build
```bash
npm run build
```

---

## 🔗 Live Application & Links

- **Live Hosted Application:** [https://cortexnote-hybrid.web.app](https://cortexnote-hybrid.web.app)
- **Firebase Project Console:** [https://console.firebase.google.com/project/cortexnote-hybrid/overview](https://console.firebase.google.com/project/cortexnote-hybrid/overview)
- **License:** Apache License 2.0 (Open Source)

---

## 📄 License

Licensed under the **Apache License, Version 2.0**. See the [LICENSE](LICENSE) file for complete details.
