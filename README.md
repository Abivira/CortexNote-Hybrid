# CortexNote Hybrid - Intelligent Knowledge Workspace

> Privacy-first, offline-ready research and note-taking powered by Firebase AI Logic Hybrid Inference.

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Firebase](https://img.shields.io/badge/Firebase-AI%20Logic-orange.svg)](https://firebase.google.com)
[![Gemini](https://img.shields.io/badge/AI-Gemini%20Nano%20%2B%20Cloud-blueviolet.svg)](https://deepmind.google/technologies/gemini/)

---

## 💡 Value Proposition

Modern researchers, students, and professionals capture sensitive thoughts, confidential meeting notes, and proprietary drafts daily. Sending every draft keystroke to cloud LLMs introduces network latency, consumes costly cloud tokens, and exposes private data to unnecessary transmission.

**CortexNote Hybrid** resolves this dilemma with a tiered dual-engine model:
1. **On-Device First (Zero Latency & Total Privacy):** Instant summaries, rapid action item extractions, and semantic tagging are computed locally inside the browser using Gemini Nano. Text never leaves the client, and the app remains fully functional even when disconnected from the internet.
2. **Cloud Fallback & Heavy Reasoning:** When deep multi-document synthesis, cross-source fact checking, or processing long documents exceeding local memory limits is needed, Firebase AI Logic transparently routes requests to cloud-hosted Gemini models.

---

## 🏛️ Hybrid AI Architecture

```
                    +------------------------------------+
                    |       User Note / Research Query   |
                    +-----------------+------------------+
                                      |
                                      v
                    +------------------------------------+
                    |     Firebase Remote Config Rules   |
                    | (e.g. maxLocalCharLimit, mode=auto)|
                    +-----------------+------------------+
                                      |
              +-----------------------+-----------------------+
              |                                               |
  (Under char limit & local available)          (Exceeds limit OR no local model)
              |                                               |
              v                                               v
+-------------------------------+              +-------------------------------+
|      ON-DEVICE INFERENCE      |              |        CLOUD INFERENCE        |
|  Gemini Nano via Web Platform |              |     Gemini 2.0 / 1.5 Flash    |
|   - Zero cloud token cost     |              |     - Deep context analysis   |
|   - 100% offline & private    |              |     - App Check protected     |
|   - Sub-second turnaround     |              |     - Multi-doc aggregation   |
+---------------+---------------+              +---------------+---------------+
                |                                               |
                +-----------------------+-----------------------+
                                        |
                                        v
                    +------------------------------------+
                    |      Unified Note & Action State   |
                    |   (IndexedDB Local + Cloud Sync)   |
                    +------------------------------------+
```

### Execution Split
- **On-Device (Gemini Nano):**
  - Instant bullet-point synthesis (< 2,000 characters)
  - Confidential entity & action item extraction
  - Real-time search query expansion while offline
- **Cloud (Gemini Cloud via Firebase AI Logic):**
  - Comprehensive report generation & cross-note knowledge graphs
  - Complex multi-step reasoning
  - Fallback execution when client browser lacks Gemini Nano hardware acceleration

---

## 🚀 Quick Setup & Development

### 1. Prerequisites
- Node.js 18+ (tested on Node 22 / 24)
- Google Chrome with built-in AI enabled (or Chrome Dev/Canary) for local Gemini Nano support
- A Firebase project with Firebase AI Logic and App Check enabled

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/your-username/cortexnote-hybrid.git
cd cortexnote-hybrid

# Install dependencies
npm install
```

### 3. Environment Variables
Copy the template configuration file:
```bash
cp .env.example .env.local
```
Fill in your Firebase credentials in `.env.local`:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=true
```

### 4. Run Development Server
```bash
npm run dev
```

### 5. Production Build
```bash
npm run build
```

---

## 🔗 Live Demo & Video Links

- **Hosted Web App:** [Coming soon on Firebase Hosting]
- **Demonstration Video:** [3-Minute YouTube Walkthrough link placeholder]
- **Repository:** Public on GitHub under the Apache 2.0 License
