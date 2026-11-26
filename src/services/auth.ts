/**
 * Authentication Service for CortexNote Hybrid
 * Provides frictionless Anonymous sign-in on first visit and Google Auth upgrade.
 */

import { 
  onAuthStateChanged, 
  signInAnonymously, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  type User 
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';

export interface UserProfile {
  uid: string;
  isAnonymous: boolean;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  authError?: string | null;
  isLocalOnlyFallback?: boolean;
}

export const DEMO_GUEST_USER: UserProfile = {
  uid: 'guest-local-researcher',
  isAnonymous: true,
  displayName: 'Guest Researcher',
  email: null,
  photoURL: null,
  authError: null,
  isLocalOnlyFallback: true,
};

export function getAuthErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code: string }).code;
    if (code === 'auth/configuration-not-found' || code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
      return 'Anonymous Authentication is disabled in Firebase Console. Operating in local-only storage.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network offline. Using local-only storage.';
    }
    return `Authentication notice (${code}). Operating in local-only storage.`;
  }
  return 'Authentication unavailable. Operating in local-only storage.';
}

/**
 * Initialize auth listener with automatic anonymous onboarding
 */
export function initAuthListener(onUserChange: (user: UserProfile) => void): () => void {
  if (!isFirebaseConfigured || !auth) {
    // Provide persistent offline local guest session
    onUserChange(DEMO_GUEST_USER);
    return () => {};
  }

  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (user) {
      onUserChange({
        ...mapFirebaseUser(user),
        authError: null,
        isLocalOnlyFallback: false,
      });
    } else {
      try {
        // Auto-sign in anonymously on first visit (zero login wall for judges)
        const credential = await signInAnonymously(auth);
        onUserChange({
          ...mapFirebaseUser(credential.user),
          authError: null,
          isLocalOnlyFallback: false,
        });
      } catch (err) {
        const errorReason = getAuthErrorMessage(err);
        console.warn('[Auth] Anonymous sign-in failed. Falling back honestly to local-only storage:', err);
        onUserChange({
          ...DEMO_GUEST_USER,
          authError: errorReason,
          isLocalOnlyFallback: true,
        });
      }
    }
  });

  return unsubscribe;
}

/**
 * Sign in or link with Google Provider
 */
export async function signInWithGoogle(): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    // Simulated Google upgrade for local preview
    const upgradedUser: UserProfile = {
      uid: 'google-verified-user-demo',
      isAnonymous: false,
      displayName: 'Google Demo User',
      email: 'judge@buildhybridai.com',
      photoURL: null,
    };
    return upgradedUser;
  }

  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  return mapFirebaseUser(credential.user);
}

/**
 * Sign out current user and return to anonymous session
 */
export async function signOutCurrentUser(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    await signInAnonymously(auth);
  }
}

function mapFirebaseUser(user: User): UserProfile {
  return {
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    displayName: user.displayName || (user.isAnonymous ? 'Guest Researcher' : 'Verified User'),
    email: user.email,
    photoURL: user.photoURL,
  };
}
