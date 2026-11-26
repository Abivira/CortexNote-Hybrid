import { useState, useEffect } from 'react';
import { Workspace } from './pages/Workspace';
import { DiagnosticsDrawer } from './components/DiagnosticsDrawer';
import { RemoteConfigModal } from './components/RemoteConfigModal';
import { checkChromeNanoAvailability, getHybridConfig, type NanoCapabilities } from './services/ai/hybridEngine';
import { initAuthListener, signInWithGoogle, signOutCurrentUser, type UserProfile } from './services/auth';

export function App() {
  const [user, setUser] = useState<UserProfile>({
    uid: 'guest-local-researcher',
    isAnonymous: true,
    displayName: 'Guest Researcher',
    email: null,
    photoURL: null,
  });

  const [nanoState, setNanoState] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Detecting Chrome Built-in AI...',
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isRemoteConfigOpen, setIsRemoteConfigOpen] = useState(false);
  const [config] = useState(getHybridConfig());

  // Session Hybrid Workload counters
  const [onDeviceCount, setOnDeviceCount] = useState(0);
  const [cloudCount, setCloudCount] = useState(0);

  // Initialize frictionless auth
  useEffect(() => {
    const unsubscribe = initAuthListener((activeUser) => {
      setUser(activeUser);
    });
    return unsubscribe;
  }, []);

  const performDiagnostics = async () => {
    setIsRefreshing(true);
    try {
      const caps = await checkChromeNanoAvailability();
      setNanoState(caps);
    } catch {
      setNanoState({
        available: false,
        status: 'unavailable',
        details: 'Failed to query local AI execution provider.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    performDiagnostics();
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      const upgraded = await signInWithGoogle();
      setUser(upgraded);
    } catch (err) {
      console.warn('[Auth] Google sign in notice:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutCurrentUser();
    } catch (err) {
      console.warn('[Auth] Sign out notice:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0d12] text-[#f4f4f5] flex flex-col font-sans overflow-x-hidden">
      
      {/* Primary Root Screen: Notes Workspace */}
      <Workspace
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onIncrementOnDevice={() => setOnDeviceCount((c) => c + 1)}
        onIncrementCloud={() => setCloudCount((c) => c + 1)}
        onOpenRemoteConfig={() => setIsRemoteConfigOpen(true)}
        onOpenDiagnostics={() => setIsSpecsOpen(true)}
      />

      {/* Diagnostics Drawer (Triggered from header icon) */}
      <DiagnosticsDrawer
        isOpen={isSpecsOpen}
        onClose={() => setIsSpecsOpen(false)}
        nanoState={nanoState}
        config={config}
        onRefresh={performDiagnostics}
        isRefreshing={isRefreshing}
      />

      {/* Remote Config Modal (Triggered from header icon) */}
      <RemoteConfigModal
        isOpen={isRemoteConfigOpen}
        onClose={() => setIsRemoteConfigOpen(false)}
        onDeviceRunCount={onDeviceCount}
        cloudRunCount={cloudCount}
      />

    </div>
  );
}

export default App;
