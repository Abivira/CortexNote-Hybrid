import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { 
  getAI, 
  getGenerativeModel, 
  GoogleAIBackend, 
  InferenceMode, 
  InferenceSource, 
  type AI,
  type GenerativeModel
} from 'firebase/ai';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager,
  getFirestore, 
  type Firestore 
} from 'firebase/firestore';
import { getAuth, type Auth } from 'firebase/auth';
import { 
  getRemoteConfig, 
  fetchAndActivate, 
  getNumber, 
  getBoolean, 
  getString, 
  type RemoteConfig 
} from 'firebase/remote-config';

// 1. Firebase Project Configuration from environment
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-project.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-project.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1234567890',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1234567890:web:abcdef123456',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && 
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  import.meta.env.VITE_FIREBASE_API_KEY !== 'demo-api-key'
);

// 2. Initialize Firebase App
export const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// 3. Configure App Check with strict environment guarding
let appCheckInstance: AppCheck | null = null;
if (typeof window !== 'undefined') {
  const isLocalDev =
    import.meta.env.DEV &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // Guard debug token: ONLY allowed in local development on localhost/127.0.0.1
  if (isLocalDev) {
    const debugTokenEnv = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
    if (debugTokenEnv) {
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugTokenEnv === 'true' ? true : debugTokenEnv;
    }
  }

  const siteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY;
  if (siteKey && siteKey.trim() !== '') {
    try {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey.trim()),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (error) {
      console.warn('[Firebase AppCheck] Initialization failed:', error);
    }
  } else if (isLocalDev && (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN) {
    // In local dev with debug token, initialize AppCheck with debug exchange provider
    try {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider('localhost-dev-key'),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (error) {
      console.warn('[Firebase AppCheck] Local dev provider initialization notice:', error);
    }
  } else {
    // In production without a configured VITE_FIREBASE_RECAPTCHA_SITE_KEY, do not initialize App Check
    // This prevents 403 Forbidden errors from unregistered debug tokens or invalid dummy keys
    console.info('[Firebase AppCheck] App Check is inactive (no VITE_FIREBASE_RECAPTCHA_SITE_KEY configured).');
  }
}
export const appCheck = appCheckInstance;
export const isAppCheckConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY &&
  import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY.trim() !== ''
);

// Polyfill window.LanguageModel if window.ai.languageModel is available (Prompt API backwards compatibility)
if (typeof window !== 'undefined') {
  const win = window as unknown as { LanguageModel?: unknown; ai?: { languageModel?: unknown } };
  if (!win.LanguageModel && win.ai?.languageModel) {
    win.LanguageModel = win.ai.languageModel;
  }
}

// 4. Initialize Firebase AI Logic (Unified Hybrid Inference SDK)
let aiInstance: AI | null = null;
try {
  aiInstance = getAI(app, {
    backend: new GoogleAIBackend(),
  });
} catch (error) {
  console.warn('[Firebase AI Logic] Initialization notice:', error);
}
export const ai = aiInstance;

// 5. Initialize Firestore with Offline-First Persistent Cache (IndexedDB)
let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  dbInstance = getFirestore(app);
}
export const db: Firestore = dbInstance;

// 6. Initialize Firebase Auth
export const auth: Auth = getAuth(app);

// 7. Initialize Remote Config with hybrid routing defaults
let remoteConfigInstance: RemoteConfig | null = null;
if (typeof window !== 'undefined') {
  try {
    remoteConfigInstance = getRemoteConfig(app);
    remoteConfigInstance.settings.minimumFetchIntervalMillis = 3600000; // 1 hour for prod, 0 for dev
    remoteConfigInstance.defaultConfig = {
      maxLocalCharLimit: 2000,
      preferOnDevice: true,
      enableCloudFallback: true,
      cloudFallbackModel: 'gemini-2.0-flash',
    };

    // Attempt background fetch & activation
    fetchAndActivate(remoteConfigInstance).catch((err) => {
      console.info('[Firebase RemoteConfig] Using default hybrid thresholds:', err.message);
    });
  } catch (err) {
    console.warn('[Firebase RemoteConfig] Init notice:', err);
  }
}
export const remoteConfig = remoteConfigInstance;

// Helper to construct a hybrid model instance with default fallbacks
export function createHybridGenerativeModel(options?: {
  mode?: InferenceMode;
  cloudModel?: string;
  systemInstruction?: string;
}): GenerativeModel | null {
  if (!ai) return null;

  return getGenerativeModel(ai, {
    mode: options?.mode ?? InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: options?.systemInstruction ? {
      createOptions: {
        initialPrompts: [
          {
            role: 'system',
            content: [{ type: 'text', value: options.systemInstruction }],
          },
        ],
      },
    } : undefined,
    inCloudParams: {
      model: options?.cloudModel ?? 'gemini-2.0-flash',
      systemInstruction: options?.systemInstruction,
    },
  });
}

export { InferenceMode, InferenceSource, getNumber, getBoolean, getString };
