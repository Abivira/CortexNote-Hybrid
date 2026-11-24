/**
 * Offline-First Cloud Firestore Notes Persistence & Management Service
 * Supports multi-note library, local cache, action item toggling, and demo seeding.
 */

import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { deepSynthesize } from './ai/noteActions';
import { type ExecutionMetadata } from './ai/hybridEngine';

export interface ActionItem {
  id: string;
  text: string;
  priority: 'HIGH' | 'MED' | 'LOW';
  completed: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  summary?: string;
  actionItems?: ActionItem[];
  deepSynthesis?: string;
  lastExecutionSource?: 'on-device' | 'cloud';
  updatedAt: number;
  createdAt: number;
}

const LOCAL_STORAGE_KEY_PREFIX = 'cortexnote_notes_';

/**
 * 3 Realistic Demo Notes for Hackathon Judges
 */
export const DEMO_NOTES: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Daily Standup & Edge AI Sprint Notes',
    content: `Meeting Notes: Firebase AI Logic Integration Strategy
• Met with mobile & web core architecture teams today.
• Identified that 78% of user notes are short drafts (< 1,500 characters) such as patient triage memos, field inspections, and daily standups.
• Decided to route all quick bullet summaries and action-item parses to on-device Gemini Nano 4.
• Key privacy win: Sensitive customer identifiers never leave the client browser.
• Next milestone: Register App Check debug tokens for team verification before Friday.
• Action: Elena to test offline PWA caching and measure battery impact on laptops.`,
    tags: ['#Standup', '#Firebase', '#Nano4'],
    lastExecutionSource: 'on-device',
    actionItems: [
      { id: 'act-1', text: 'Register App Check debug tokens for team verification before Friday.', priority: 'HIGH', completed: true },
      { id: 'act-2', text: 'Elena to test offline PWA caching and measure battery impact.', priority: 'MED', completed: false }
    ],
    summary: '• 78% of micro-interactions route on-device with Gemini Nano 4.\n• Eliminates cloud token costs for daily short drafts.\n• App Check tokens active for security attestation.'
  },
  {
    title: 'Private Clinical Triage Memo (HIPAA Restricted)',
    content: `PATIENT ADMISSION & TRIAGE NOTE — CONFIDENTIAL
Patient ID: #PX-8941 | Date: Nov 24, 2026 | Unit: Urgent Care 4B
Subject: Recurrent acute migraine with visual aura and mild photophobia.
Vitals: BP 124/82, HR 72, SpO2 99% on room air, Afebrile.
Assessment: Episodic migraine without aura complications. Patient reports high screen time and sleep disruption over the past 3 weeks.
Plan:
1. Prescribe Sumatriptan 50mg as needed at onset of aura.
2. Recommend digital eye-strain reduction protocol and hydration tracking.
3. Schedule 4-week neurological follow-up if symptoms persist.
Privacy Constraint: This record contains protected health information (PHI). Under no circumstance should raw clinical text be forwarded to third-party public cloud endpoints. Execution must remain strictly on-device.`,
    tags: ['#Clinical', '#Privacy', '#Healthcare', '#HIPAA'],
    lastExecutionSource: 'on-device',
    actionItems: [
      { id: 'act-3', text: 'Prescribe Sumatriptan 50mg at onset of aura.', priority: 'HIGH', completed: false },
      { id: 'act-4', text: 'Schedule 4-week neurological follow-up if symptoms persist.', priority: 'MED', completed: false }
    ],
    summary: '• Clinical triage for migraine with aura; PHI restricted to local device.\n• Prescribed Sumatriptan and hydration tracking.\n• 4-week follow-up planned.'
  },
  {
    title: 'Research Analysis: Edge SLMs vs Cloud Foundation Architectures',
    content: `Comprehensive Research Memo: Hybrid Inference Tradeoffs in Edge AI & Cloud Orchestration

1. Background & Problem Statement
In generative AI client applications, traditional architectures route 100% of user prompts over the internet to centralized cloud data centers. While this allows access to massive multi-billion parameter foundation models, it introduces substantial drawbacks: non-trivial round-trip network latency (often 800ms - 2,500ms before initial token rendering), severe operational cloud token expenditures, continuous vulnerability to network dropouts during mobile or offline usage, and heightened data residency/privacy compliance burdens under HIPAA and GDPR.

2. The Firebase AI Logic Hybrid Paradigm
With the advent of high-performance Web-integrated Small Language Models (SLMs) such as Gemini Nano 4 running via browser hardware acceleration (DirectML/WebGPU), client devices can now perform semantic understanding and text synthesis at zero cloud operational cost. The optimal architectural pattern is a split-brain tiered execution:
- Tier 1 (On-Device Inference): Micro-interactions (< 2,000 characters) comprising quick summaries, entity sanitization, topic tagging, and personal query expansion execute directly on client silicon. This guarantees sub-200ms latency, zero cloud costs, and full offline operability.
- Tier 2 (Cloud Fallback & Deep Reasoning): Heavy tasks exceeding local context windows, deep multi-source cross-document synthesis, and complex analytical reasoning transparently escalate to Google Cloud Gemini models protected by Firebase App Check.

3. Cryptographic Security & App Check Boundaries
Direct client-to-cloud API access has historically required either exposing secret API keys or running custom proxy backends. Firebase AI Logic pairs with Firebase App Check to attest client authenticity via reCAPTCHA v3 or device-integrity providers. Unauthenticated or tampered traffic is dropped at the edge before consuming Gemini cloud quota.

4. Performance Benchmarks & Economics
Empirical tests reveal a 72% overall reduction in cloud API fees when filtering conversational drafts through local Gemini Nano before syncing structured artifacts to Cloud Firestore. Users operating in constrained connectivity environments (airplanes, rural healthcare clinics, transit) report seamless continuity.

5. Strategic Next Steps
Deploy adaptive client-side caching for local embeddings, configure Firebase Remote Config dynamic limits for low-RAM mobile targets, and scale Firestore offline synchronization to ensure real-time state durability.`,
    tags: ['#Architecture', '#CloudGemini', '#Research', '#Benchmarks'],
    lastExecutionSource: 'cloud',
    summary: '• Split-brain architecture: Gemini Nano on-device for drafts + Cloud Gemini for synthesis.\n• 72% reduction in cloud API costs across daily micro-tasks.\n• App Check verifies client requests at edge.',
    deepSynthesis: `#### Executive Synthesis [Google Cloud Gemini]\n1. Strategic Architecture: Edge-local execution eliminates cloud compute overhead on 80% of daily transactions.\n2. Security Boundary: Firebase App Check prevents credential scraping and limits cloud access to attested clients.\n3. Latency Profile: DirectML acceleration delivers sub-180ms TTFT on modern client hardware.`
  }
];

/**
 * Load notes for current user (with real-time Firestore sync and offline fallback)
 */
export function subscribeToNotes(
  uid: string, 
  onNotesUpdate: (notes: Note[]) => void
): () => void {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${uid}`;
  const getCachedNotes = (): Note[] => {
    try {
      const saved = localStorage.getItem(localKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  // Seed initial cached notes immediately so UI renders with zero lag
  const cached = getCachedNotes();
  if (cached.length > 0) {
    onNotesUpdate(cached);
  }

  if (!isFirebaseConfigured || !db) {
    if (cached.length === 0) {
      seedDemoNotes(uid).then(onNotesUpdate);
    }
    return () => {};
  }

  // Subscribe to Firestore collection with offline persistent cache
  try {
    const notesRef = collection(db, 'users', uid, 'notes');
    const q = query(notesRef, orderBy('updatedAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const liveNotes: Note[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        liveNotes.push({
          id: docSnap.id,
          title: data.title || 'Untitled Note',
          content: data.content || '',
          tags: data.tags || [],
          summary: data.summary,
          actionItems: data.actionItems,
          deepSynthesis: data.deepSynthesis,
          lastExecutionSource: data.lastExecutionSource,
          updatedAt: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : (data.updatedAt || Date.now()),
          createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
        });
      });

      if (liveNotes.length === 0 && cached.length === 0) {
        seedDemoNotes(uid).then(onNotesUpdate);
      } else {
        localStorage.setItem(localKey, JSON.stringify(liveNotes));
        onNotesUpdate(liveNotes);
      }
    }, (err) => {
      console.warn('[Firestore] Real-time listener offline fallback:', err.message);
      onNotesUpdate(getCachedNotes());
    });

    return unsubscribe;
  } catch (err) {
    console.warn('[Firestore] Init error, using offline store:', err);
    return () => {};
  }
}

/**
 * Persist a note to Firestore and local cache
 */
export async function saveNote(uid: string, note: Note): Promise<void> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${uid}`;
  try {
    const existing: Note[] = JSON.parse(localStorage.getItem(localKey) || '[]');
    const index = existing.findIndex((n) => n.id === note.id);
    if (index >= 0) {
      existing[index] = note;
    } else {
      existing.unshift(note);
    }
    localStorage.setItem(localKey, JSON.stringify(existing));
  } catch {
    // Ignore localStorage quota errors
  }

  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'users', uid, 'notes', note.id);
      await setDoc(docRef, {
        title: note.title,
        content: note.content,
        tags: note.tags,
        summary: note.summary || null,
        actionItems: note.actionItems || [],
        deepSynthesis: note.deepSynthesis || null,
        lastExecutionSource: note.lastExecutionSource || null,
        updatedAt: serverTimestamp(),
        createdAt: note.createdAt,
      }, { merge: true });
    } catch (err) {
      console.info('[Firestore] Saved locally in offline persistent queue:', err);
    }
  }
}

/**
 * Delete a note
 */
export async function deleteNote(uid: string, noteId: string): Promise<void> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${uid}`;
  try {
    const existing: Note[] = JSON.parse(localStorage.getItem(localKey) || '[]');
    const filtered = existing.filter((n) => n.id !== noteId);
    localStorage.setItem(localKey, JSON.stringify(filtered));
  } catch {
    // Ignore
  }

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
    } catch (err) {
      console.info('[Firestore] Note deleted in offline queue:', err);
    }
  }
}

/**
 * Seed 3 realistic notes for immediate judge testing
 */
export async function seedDemoNotes(uid: string): Promise<Note[]> {
  const seededNotes: Note[] = DEMO_NOTES.map((demo, idx) => ({
    ...demo,
    id: `demo-${idx + 1}-${Date.now()}`,
    createdAt: Date.now() - (idx * 3600000),
    updatedAt: Date.now() - (idx * 1800000),
  }));

  for (const n of seededNotes) {
    await saveNote(uid, n);
  }

  return seededNotes;
}

/**
 * Cross-Note Multi-Document Synthesis via Cloud Gemini
 */
export async function multiNoteSynthesize(
  notes: Note[],
  onToken: (token: string, full: string) => void
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const combinedContext = notes.map((n, i) => `=== SOURCE DOCUMENT ${i + 1}: ${n.title} ===\n${n.content}\n`).join('\n\n');
  
  return deepSynthesize(combinedContext, {
    routingOverride: 'force-cloud',
    callbacks: {
      onToken,
    },
  });
}
