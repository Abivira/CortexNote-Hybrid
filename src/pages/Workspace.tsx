import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Tag as TagIcon, 
  Zap, 
  Cloud, 
  CheckSquare, 
  FileText, 
  BrainCircuit, 
  Sparkles, 
  Clock, 
  Copy, 
  Check, 
  RotateCw,
  Sliders,
  CheckCircle2,
  HardDrive,
  WifiOff,
  AlertCircle,
  Shield,
  ShieldAlert,
  Info,
  X,
  LogIn,
  LogOut,
  Activity
} from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { 
  type Note, 
  type ActionItem, 
  type SaveResult,
  subscribeToNotes, 
  saveNote, 
  deleteNote, 
  seedDemoNotes, 
  multiNoteSynthesize,
  setFirestoreNetworkState 
} from '../services/notesService';
import { 
  summarizeNote, 
  extractActionItems, 
  generateTags, 
  deepSynthesize 
} from '../services/ai/noteActions';
import { 
  getHybridConfig, 
  determineRoutingDecision,
  checkChromeNanoAvailability,
  type PrivacyMode,
  type NanoCapabilities, 
  type ExecutionMetadata 
} from '../services/ai/hybridEngine';
import { type UserProfile } from '../services/auth';

// Configure marked for safe GFM parsing
marked.setOptions({
  breaks: true,
  gfm: true,
});

/**
 * Safely parse Markdown to HTML and sanitize with DOMPurify
 */
function renderSanitizedMarkdown(content: string): string {
  if (!content) return '';
  const rawHtml = marked.parse(content) as string;
  return DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
  });
}

interface WorkspaceProps {
  user: UserProfile;
  onGoogleSignIn?: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  onIncrementOnDevice: () => void;
  onIncrementCloud: () => void;
  onOpenRemoteConfig: () => void;
  onOpenDiagnostics?: () => void;
}

export const Workspace: React.FC<WorkspaceProps> = ({
  user,
  onGoogleSignIn,
  onSignOut,
  onIncrementOnDevice,
  onIncrementCloud,
  onOpenRemoteConfig,
  onOpenDiagnostics,
}) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [isMultiSynthesizing, setIsMultiSynthesizing] = useState(false);
  const [multiSynthesisOutput, setMultiSynthesisOutput] = useState<string | null>(null);
  
  // Mobile responsive view switcher ('library' | 'editor' | 'insights')
  const [mobileTab, setMobileTab] = useState<'library' | 'editor' | 'insights'>('editor');

  // AI execution state
  const [activeTab, setActiveTab] = useState<'summary' | 'actions' | 'synthesis'>('summary');
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>('auto');
  const [nanoCaps, setNanoCaps] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Detecting Chrome Built-in AI...',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [streamingDelta, setStreamingDelta] = useState('');
  const [telemetry, setTelemetry] = useState<ExecutionMetadata | null>(null);
  const [saveResult, setSaveResult] = useState<SaveResult>({
    status: user.isLocalOnlyFallback ? 'saved-locally' : 'idle',
    message: user.authError || 'Ready',
    timestamp: Date.now(),
  });
  const [isCopied, setIsCopied] = useState(false);
  const [config] = useState(getHybridConfig());
  const [actionError, setActionError] = useState<string | null>(null);

  // Pre-Send Cloud Notice State
  const [pendingCloudNotice, setPendingCloudNotice] = useState<{
    type: 'single' | 'multi';
    action?: 'summary' | 'actions' | 'tags' | 'synthesis';
    reason: string;
  } | null>(null);
  const [rememberCloudChoice, setRememberCloudChoice] = useState(false);
  const [sessionCloudApproved, setSessionCloudApproved] = useState(false);

  // Probe local Chrome Gemini Nano availability on mount
  useEffect(() => {
    checkChromeNanoAvailability().then(setNanoCaps);
  }, []);

  // Handle Privacy Mode Switching (enforcing true zero-egress in local-only)
  const handleModeChange = async (mode: PrivacyMode) => {
    setPrivacyMode(mode);
    setActionError(null);
    await setFirestoreNetworkState(mode);
    if (mode === 'local-only') {
      setSaveResult({
        status: 'saved-locally',
        message: 'Local-only mode active: Cloud sync disabled',
        timestamp: Date.now(),
      });
    } else {
      if (activeNote) {
        setSaveResult({ status: 'saving', message: 'Syncing to cloud...', timestamp: Date.now() });
        const res = await saveNote(user.uid, activeNote, {
          privacyMode: mode,
          isLocalOnlyFallback: user.isLocalOnlyFallback,
          authError: user.authError,
        });
        setSaveResult(res);
      }
    }
  };

  // Subscribe to real-time notes
  useEffect(() => {
    const unsubscribe = subscribeToNotes(
      user.uid, 
      (loadedNotes) => {
        setNotes(loadedNotes);
        if (loadedNotes.length > 0 && !activeNoteId) {
          setActiveNoteId(loadedNotes[0].id);
        }
      },
      (status) => {
        setSaveResult(status);
      }
    );
    return unsubscribe;
  }, [user.uid]);

  const activeNote = useMemo(() => {
    return notes.find((n) => n.id === activeNoteId) || null;
  }, [notes, activeNoteId]);

  // Filter notes by search & tag
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchesSearch = 
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTag = !selectedTag || n.tags.includes(selectedTag);
      return matchesSearch && matchesTag;
    });
  }, [notes, searchQuery, selectedTag]);

  // Unique tags for tag pills
  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [notes]);

  // Auto-save debounced handler for title and content
  const handleUpdateNote = async (updatedFields: Partial<Note>) => {
    if (!activeNote) return;
    setSaveResult({
      status: 'saving',
      message: 'Saving changes...',
      timestamp: Date.now(),
    });

    const updated: Note = {
      ...activeNote,
      ...updatedFields,
      updatedAt: Date.now(),
    };

    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    const res = await saveNote(user.uid, updated, {
      privacyMode,
      isLocalOnlyFallback: user.isLocalOnlyFallback,
      authError: user.authError,
    });
    setSaveResult(res);
  };

  const handleCreateNewNote = async () => {
    setSaveResult({ status: 'saving', message: 'Creating note...', timestamp: Date.now() });
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: 'Untitled Note',
      content: '',
      tags: ['#Draft'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const res = await saveNote(user.uid, newNote, {
      privacyMode,
      isLocalOnlyFallback: user.isLocalOnlyFallback,
      authError: user.authError,
    });
    setSaveResult(res);
    setActiveNoteId(newNote.id);
    setMobileTab('editor');
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(user.uid, noteId, { privacyMode });
    if (activeNoteId === noteId) {
      const remaining = notes.filter((n) => n.id !== noteId);
      setActiveNoteId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const handleSeedDemos = async () => {
    setSaveResult({ status: 'saving', message: 'Loading demo notes...', timestamp: Date.now() });
    const seeded = await seedDemoNotes(user.uid, privacyMode);
    setNotes(seeded);
    if (seeded.length > 0) setActiveNoteId(seeded[0].id);
    setSaveResult({
      status: privacyMode === 'local-only' || user.isLocalOnlyFallback ? 'saved-locally' : 'saved-cloud',
      message: privacyMode === 'local-only' 
        ? 'Demo notes loaded into local storage'
        : (user.isLocalOnlyFallback ? 'Demo notes loaded locally (Auth failed)' : 'Demo notes synced to Cloud Firestore'),
      timestamp: Date.now(),
    });
  };

  // Toggle action item completed checkbox
  const handleToggleActionItem = async (itemId: string) => {
    if (!activeNote || !activeNote.actionItems) return;
    const updatedItems = activeNote.actionItems.map((item) => 
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    await handleUpdateNote({ actionItems: updatedItems });
  };

  // User Action Trigger: Inspects routing and enforces Pre-Send Confirmation if routing to cloud
  const triggerAction = (action: 'summary' | 'actions' | 'tags' | 'synthesis') => {
    setActionError(null);
    if (!activeNote || !activeNote.content.trim() || isProcessing) return;

    // 1. Local-Only Mode Checks (Strict zero network egress)
    if (privacyMode === 'local-only') {
      if (action === 'synthesis') {
        setActionError('Deep Synthesis requires Google Cloud Gemini and is blocked in Local-only mode.');
        return;
      }
      if (!nanoCaps.available) {
        setActionError('Chrome Gemini Nano is unavailable on this browser. Cloud fallback is blocked in Local-only mode.');
        return;
      }
      handleExecuteAction(action);
      return;
    }

    // 2. On-Device AI Mode Checks (Never calls cloud inference)
    if (privacyMode === 'on-device-ai') {
      if (!nanoCaps.available) {
        setActionError('Chrome Gemini Nano is unavailable on this browser. Cloud fallback is disabled in On-device AI mode.');
        return;
      }
      if (action === 'synthesis') {
        setActionError('Deep Synthesis requires Google Cloud Gemini and is disabled in On-device AI mode.');
        return;
      }
      handleExecuteAction(action);
      return;
    }

    // 3. Auto Mode: Evaluate if request will route to cloud
    const decision = determineRoutingDecision(
      activeNote.content.length,
      action,
      privacyMode,
      nanoCaps.available,
      typeof navigator !== 'undefined' ? navigator.onLine : true
    );

    if (decision.targetSource === 'cloud' && !sessionCloudApproved) {
      setPendingCloudNotice({
        type: 'single',
        action,
        reason: decision.reason,
      });
      return;
    }

    handleExecuteAction(action);
  };

  const triggerMultiSynthesis = () => {
    setActionError(null);
    if (selectedNoteIds.length < 2 || isMultiSynthesizing) return;

    if (privacyMode === 'local-only' || privacyMode === 'on-device-ai') {
      setActionError(`Multi-Note Deep Synthesis requires Cloud Gemini and is blocked in ${privacyMode === 'local-only' ? 'Local-only' : 'On-device AI'} mode.`);
      return;
    }

    if (!sessionCloudApproved) {
      setPendingCloudNotice({
        type: 'multi',
        reason: `Cross-note reasoning across ${selectedNoteIds.length} notes requires Google Cloud Gemini's high-context reasoning window.`,
      });
      return;
    }

    handleMultiNoteSynthesis();
  };

  const handleConfirmCloudNotice = () => {
    if (!pendingCloudNotice) return;
    if (rememberCloudChoice) {
      setSessionCloudApproved(true);
    }
    const notice = pendingCloudNotice;
    setPendingCloudNotice(null);

    if (notice.type === 'single' && notice.action) {
      handleExecuteAction(notice.action);
    } else if (notice.type === 'multi') {
      handleMultiNoteSynthesis();
    }
  };

  // Run AI Action and persist result
  const handleExecuteAction = async (action: 'summary' | 'actions' | 'tags' | 'synthesis') => {
    if (!activeNote || !activeNote.content.trim() || isProcessing) return;

    setIsProcessing(true);
    setStreamingDelta('');
    setTelemetry(null);
    setActionError(null);

    const onToken = (_token: string, full: string) => {
      setStreamingDelta(full);
    };

    try {
      if (action === 'summary') {
        setActiveTab('summary');
        const res = await summarizeNote(activeNote.content, {
          privacyMode,
          callbacks: { onToken },
        });
        setTelemetry(res.metadata);
        if (res.metadata.executionSource === 'on-device') onIncrementOnDevice();
        else onIncrementCloud();
        await handleUpdateNote({
          summary: res.text,
          lastExecutionSource: res.metadata.executionSource,
        });
      } else if (action === 'actions') {
        setActiveTab('actions');
        const res = await extractActionItems(activeNote.content, {
          privacyMode,
          callbacks: { onToken },
        });
        setTelemetry(res.metadata);
        if (res.metadata.executionSource === 'on-device') onIncrementOnDevice();
        else onIncrementCloud();

        // Parse extracted action items into structured checkbox records
        const lines = res.text.split('\n');
        const parsedItems: ActionItem[] = [];
        lines.forEach((line, i) => {
          const trimmed = line.replace(/^[•\-\*\d\.]+\s*/, '').trim();
          if (trimmed.length > 4) {
            let priority: 'HIGH' | 'MED' | 'LOW' = 'MED';
            if (trimmed.toUpperCase().includes('[HIGH]')) priority = 'HIGH';
            else if (trimmed.toUpperCase().includes('[LOW]')) priority = 'LOW';
            const cleanText = trimmed.replace(/\[(HIGH|MED|LOW)\]/i, '').trim();
            parsedItems.push({
              id: `item-${Date.now()}-${i}`,
              text: cleanText,
              priority,
              completed: false,
            });
          }
        });

        await handleUpdateNote({
          actionItems: parsedItems.length > 0 ? parsedItems : undefined,
          lastExecutionSource: res.metadata.executionSource,
        });
      } else if (action === 'tags') {
        const res = await generateTags(activeNote.content, {
          privacyMode,
          callbacks: { onToken },
        });
        setTelemetry(res.metadata);
        if (res.metadata.executionSource === 'on-device') onIncrementOnDevice();
        else onIncrementCloud();
        const mergedTags = Array.from(new Set([...activeNote.tags, ...res.tags]));
        await handleUpdateNote({
          tags: mergedTags,
          lastExecutionSource: res.metadata.executionSource,
        });
      } else if (action === 'synthesis') {
        setActiveTab('synthesis');
        const res = await deepSynthesize(activeNote.content, {
          privacyMode,
          callbacks: { onToken },
        });
        setTelemetry(res.metadata);
        if (res.metadata.executionSource === 'on-device') onIncrementOnDevice();
        else onIncrementCloud();
        await handleUpdateNote({
          deepSynthesis: res.text,
          lastExecutionSource: res.metadata.executionSource,
        });
      }
    } catch (err) {
      console.error('[Workspace] Action error:', err);
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsProcessing(false);
      setStreamingDelta('');
    }
  };

  // Multi-Note Cloud Synthesis
  const handleMultiNoteSynthesis = async () => {
    if (selectedNoteIds.length < 2 || isMultiSynthesizing) return;
    setIsMultiSynthesizing(true);
    setMultiSynthesisOutput('');
    setActionError(null);

    const targetNotes = notes.filter((n) => selectedNoteIds.includes(n.id));
    try {
      const res = await multiNoteSynthesize(targetNotes, (_tok, full) => {
        setMultiSynthesisOutput(full);
      }, privacyMode);
      onIncrementCloud();
      setTelemetry(res.metadata);
      setActiveTab('synthesis');
    } catch (err) {
      console.error('[Workspace] Multi-synthesis error:', err);
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsMultiSynthesizing(false);
    }
  };

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const charCount = activeNote?.content.length || 0;
  const isOverThreshold = charCount > config.maxLocalCharLimit;

  // Active text to display in right panel
  const currentSummaryText = activeNote?.summary || '';
  const currentSynthesisText = multiSynthesisOutput || activeNote?.deepSynthesis || '';

  return (
    <div className="min-h-screen bg-[#0c0d12] text-[#f4f4f5] flex flex-col font-sans">
      
      {/* 1. SLIM TOP HEADER */}
      <header className="h-14 border-b border-[#27272a] bg-[#12131a] px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-20">
        
        {/* Left: Brand & Local AI Indicator */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
            <h1 className="font-semibold text-base tracking-tight text-white">
              CortexNote
            </h1>
          </div>
          <span 
            className={`hidden md:inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded border ${
              nanoCaps.available 
                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40' 
                : 'bg-zinc-800/40 text-zinc-400 border-zinc-700/40'
            }`}
            title={nanoCaps.details}
          >
            {nanoCaps.available ? '● Gemini Nano Ready' : '○ Nano Offline'}
          </span>
        </div>

        {/* Center: 3 Privacy Modes Selector */}
        <div className="flex items-center bg-[#181922] p-0.5 rounded-lg border border-[#27272a] text-xs">
          <button
            type="button"
            onClick={() => handleModeChange('local-only')}
            className={`px-2.5 py-1 rounded font-medium transition cursor-pointer text-xs ${
              privacyMode === 'local-only'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Zero network egress: Cloud sync and Cloud AI disabled"
          >
            Local only
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('on-device-ai')}
            className={`px-2.5 py-1 rounded font-medium transition cursor-pointer text-xs ${
              privacyMode === 'on-device-ai'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Gemini Nano on-device AI only; notes sync to Cloud Firestore"
          >
            On-device AI
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('auto')}
            className={`px-2.5 py-1 rounded font-medium transition cursor-pointer text-xs ${
              privacyMode === 'auto'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="On-device first; prompts for cloud confirmation when required"
          >
            Auto
          </button>
        </div>

        {/* Right: Real Save/Sync Status & Account */}
        <div className="flex items-center gap-3 shrink-0 text-xs">
          
          {/* Real Save/Sync State Badge */}
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-xs" title={saveResult.message}>
            {saveResult.status === 'saving' && (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </span>
            )}
            {saveResult.status === 'saved-cloud' && (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Saved to cloud</span>
              </span>
            )}
            {saveResult.status === 'saved-locally' && (
              <span className="inline-flex items-center gap-1.5 text-zinc-300">
                <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
                <span>Saved locally only</span>
              </span>
            )}
            {saveResult.status === 'offline-sync-later' && (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline: will sync later</span>
              </span>
            )}
            {saveResult.status === 'sync-failed-auth' && (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Not synced: sign-in failed</span>
              </span>
            )}
            {saveResult.status === 'sync-failed-permission' && (
              <span className="inline-flex items-center gap-1.5 text-red-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Not synced: permission denied</span>
              </span>
            )}
            {saveResult.status === 'sync-failed-error' && (
              <span className="inline-flex items-center gap-1.5 text-red-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Not synced: write error</span>
              </span>
            )}
            {saveResult.status === 'idle' && (
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <Check className="w-3.5 h-3.5" />
                <span>Ready</span>
              </span>
            )}
          </div>

          {/* Account Authentication Button */}
          {user.isAnonymous ? (
            onGoogleSignIn && (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1.5 cursor-pointer"
                title="Sign in with Google"
              >
                <LogIn className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden md:inline">Sign In</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-zinc-300 font-medium truncate max-w-[100px] text-xs">
                {user.displayName || user.email || 'User'}
              </span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-zinc-400 hover:text-zinc-200 p-1"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Remote Config Trigger */}
          <button
            type="button"
            onClick={onOpenRemoteConfig}
            className="text-zinc-400 hover:text-zinc-200 p-1.5 rounded hover:bg-zinc-800/40 transition cursor-pointer"
            title="Remote Config Limits"
          >
            <Sliders className="w-4 h-4 text-zinc-400" />
          </button>

          {/* Diagnostics trigger */}
          {onOpenDiagnostics && (
            <button
              type="button"
              onClick={onOpenDiagnostics}
              className="text-zinc-400 hover:text-zinc-200 p-1.5 rounded hover:bg-zinc-800/40 transition cursor-pointer"
              title="Hardware & Nano Diagnostics"
            >
              <Activity className="w-4 h-4 text-zinc-400" />
            </button>
          )}

        </div>
      </header>

      {/* 2. AUTH / PRIVACY STATE BANNER */}
      {user.authError && (
        <div className="px-4 py-2 bg-amber-950/40 border-b border-amber-800/30 text-amber-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{user.authError}</span>
          </div>
          <span className="font-mono text-[11px] text-amber-400/90">Local storage active</span>
        </div>
      )}

      {privacyMode === 'local-only' && (
        <div className="px-4 py-1.5 bg-emerald-950/30 border-b border-emerald-800/30 text-emerald-400 text-xs flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>Local-only mode: Zero network egress. Cloud sync and Cloud inference are completely disabled.</span>
        </div>
      )}

      {/* MOBILE TAB SWITCHER (< 768px) */}
      <div className="md:hidden flex items-center border-b border-[#27272a] bg-[#12131a] text-xs">
        <button
          type="button"
          onClick={() => setMobileTab('library')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'library' ? 'border-blue-500 text-white' : 'border-transparent text-zinc-400'
          }`}
        >
          Notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('editor')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'editor' ? 'border-blue-500 text-white' : 'border-transparent text-zinc-400'
          }`}
        >
          Editor
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('insights')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'insights' ? 'border-blue-500 text-white' : 'border-transparent text-zinc-400'
          }`}
        >
          AI Insights
        </button>
      </div>

      {/* 3. THREE-PANE BODY WORKSPACE */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
        
        {/* PANE 1: NOTE LIBRARY (Left, 3 Cols) */}
        <aside className={`${mobileTab === 'library' ? 'flex' : 'hidden'} md:flex md:col-span-3 border-r border-[#27272a] bg-[#0f1015] p-3 sm:p-4 flex-col gap-3 overflow-y-auto`}>
          
          {/* Header & New Note */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 font-mono">
              Notes ({notes.length})
            </span>
            <button
              type="button"
              onClick={handleCreateNewNote}
              className="btn-primary p-1.5 rounded text-white transition cursor-pointer"
              title="Create new note"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search notes or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded bg-[#16171f] border border-[#27272a] text-xs text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-blue-500"
            />
          </div>

          {/* Tag Filter Pills */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`px-2 py-0.5 rounded text-xs transition cursor-pointer ${
                  !selectedTag ? 'bg-zinc-700 text-white font-medium' : 'bg-zinc-800/60 text-zinc-400 hover:text-white'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-2 py-0.5 rounded text-xs transition cursor-pointer shrink-0 ${
                    selectedTag === tag ? 'bg-blue-600 text-white font-medium' : 'bg-zinc-800/60 text-zinc-400 hover:text-white'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-0.5">
            {filteredNotes.length === 0 ? (
              <div className="py-12 text-center text-zinc-500 text-xs flex flex-col items-center gap-2">
                <FileText className="w-8 h-8 opacity-40" />
                <p>No notes found.</p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isActive = note.id === activeNoteId;
                const isSelectedForMulti = selectedNoteIds.includes(note.id);

                return (
                  <div
                    key={note.id}
                    onClick={() => {
                      setActiveNoteId(note.id);
                      setMobileTab('editor');
                    }}
                    className={`group p-2.5 rounded-lg border transition cursor-pointer flex flex-col gap-1 text-left ${
                      isActive 
                        ? 'bg-[#181a24] border-blue-500/50 text-white' 
                        : 'bg-[#13141c] border-[#22242e] hover:border-[#2f3240] text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 truncate">
                        <input
                          type="checkbox"
                          checked={isSelectedForMulti}
                          onChange={(e) => {
                            e.stopPropagation();
                            setSelectedNoteIds((prev) => 
                              e.target.checked ? [...prev, note.id] : prev.filter((id) => id !== note.id)
                            );
                          }}
                          className="w-3.5 h-3.5 rounded bg-zinc-800 border-zinc-700 text-blue-500 cursor-pointer"
                          title="Select for cross-document synthesis"
                        />
                        <span className="font-semibold text-xs truncate">
                          {note.title || 'Untitled Note'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {note.lastExecutionSource && (
                          <span 
                            className={`w-2 h-2 rounded-full ${note.lastExecutionSource === 'on-device' ? 'bg-emerald-400' : 'bg-blue-400'}`}
                            title={`Last executed on: ${note.lastExecutionSource}`}
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNote(note.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-zinc-500 hover:text-red-400 transition"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                      {note.content || 'Empty note...'}
                    </p>

                    <div className="flex items-center gap-1 text-[10px] text-zinc-500 flex-wrap">
                      {note.tags.slice(0, 3).map((t) => (
                        <span key={t} className="px-1.5 py-0.5 bg-zinc-800/60 rounded">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Actions */}
          <div className="pt-2 border-t border-[#27272a] flex flex-col gap-2">
            <button
              type="button"
              onClick={handleSeedDemos}
              className="btn-secondary w-full py-1.5 px-3 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Load 3 Demo Notes</span>
            </button>

            {selectedNoteIds.length >= 2 && (
              <button
                type="button"
                onClick={triggerMultiSynthesis}
                disabled={isMultiSynthesizing}
                className="btn-primary w-full py-1.5 px-3 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Synthesize {selectedNoteIds.length} Selected</span>
              </button>
            )}
          </div>

        </aside>

        {/* PANE 2: CENTER NOTE EDITOR (Middle, 5 Cols) */}
        <main className={`${mobileTab === 'editor' ? 'flex' : 'hidden'} md:flex md:col-span-5 border-r border-[#27272a] bg-[#0c0d12] p-4 sm:p-5 flex-col gap-3 overflow-y-auto`}>
          {activeNote ? (
            <>
              {/* Note Title Input */}
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => handleUpdateNote({ title: e.target.value })}
                placeholder="Note Title..."
                className="w-full bg-transparent text-lg sm:text-xl font-semibold text-white outline-none border-b border-[#27272a] pb-1.5 focus:border-blue-500"
              />

              {/* Tags Bar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <TagIcon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                {activeNote.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300 text-xs font-mono">
                    {t}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => triggerAction('tags')}
                  disabled={isProcessing}
                  className="text-xs text-blue-400 hover:text-blue-300 px-2 py-0.5 rounded bg-blue-950/40 border border-blue-800/40 cursor-pointer disabled:opacity-50"
                >
                  + Auto-tag with AI
                </button>
              </div>

              {/* Content Textarea */}
              <textarea
                value={activeNote.content}
                onChange={(e) => handleUpdateNote({ content: e.target.value })}
                rows={16}
                placeholder="Write your research notes, clinical memos, or observations here..."
                className="flex-1 w-full bg-transparent text-zinc-200 text-sm sm:text-base leading-relaxed outline-none resize-none placeholder:text-zinc-600 font-sans"
              />

              {/* Character Count & Threshold Meter */}
              <div className="pt-2.5 border-t border-[#27272a] flex items-center justify-between text-xs font-mono text-zinc-400">
                <div className="flex items-center gap-2">
                  <span className={isOverThreshold ? 'text-blue-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {charCount.toLocaleString()}
                  </span>
                  <span className="text-zinc-600">/</span>
                  <span>{config.maxLocalCharLimit.toLocaleString()} chars</span>
                </div>

                <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                  isOverThreshold 
                    ? 'bg-blue-950/40 text-blue-300 border border-blue-800/40' 
                    : 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/40'
                }`}>
                  {isOverThreshold ? 'Cloud Target' : 'Local Target'}
                </span>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 py-24 gap-2">
              <FileText className="w-10 h-10 opacity-30" />
              <p className="text-xs">Select or create a note to start editing.</p>
            </div>
          )}
        </main>

        {/* PANE 3: AI INSIGHTS & SUMMARY PANEL (Right, 4 Cols) */}
        <section className={`${mobileTab === 'insights' ? 'flex' : 'hidden'} md:flex md:col-span-4 bg-[#0f1015] p-4 sm:p-5 flex-col gap-3.5 overflow-y-auto`}>
          
          {/* Action Trigger Matrix */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => triggerAction('summary')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="btn-secondary py-2 px-1 rounded-lg text-xs flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-medium text-xs">Summarize</span>
            </button>

            <button
              type="button"
              onClick={() => triggerAction('actions')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="btn-secondary py-2 px-1 rounded-lg text-xs flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-medium text-xs">Actions</span>
            </button>

            <button
              type="button"
              onClick={() => triggerAction('synthesis')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="btn-primary py-2 px-1 rounded-lg text-xs flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40 shadow-sm"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-white" />
              <span className="font-medium text-xs">Synthesis</span>
            </button>
          </div>

          {/* Action Error Banner */}
          {actionError && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-red-200 text-xs flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <div className="flex-1 leading-snug">{actionError}</div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Provenance & Telemetry Bar */}
          {telemetry && (
            <div className="p-2.5 rounded-lg bg-[#14151e] border border-[#27272a] flex flex-col gap-1 text-xs">
              <div className="flex items-center justify-between">
                {telemetry.executionSource === 'on-device' ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950/40 text-emerald-300 border border-emerald-800/40">
                    <Zap className="w-3 h-3 text-emerald-400" />
                    Summarised on-device
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-950/40 text-blue-300 border border-blue-800/40">
                    <Cloud className="w-3 h-3 text-blue-400" />
                    Summarised in the cloud
                  </span>
                )}
                <span className="font-mono text-[11px] text-zinc-400">
                  TTFT: {telemetry.timeToFirstTokenMs}ms • Latency: {telemetry.totalLatencyMs}ms
                </span>
              </div>
              <div className="text-[11px] text-zinc-500 leading-relaxed truncate" title={telemetry.reason}>
                {telemetry.reason}
              </div>
            </div>
          )}

          {/* Tab Selector */}
          <div className="flex items-center border-b border-[#27272a] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'summary' ? 'text-white border-b-2 border-blue-500' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'actions' ? 'text-white border-b-2 border-blue-500' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Actions ({activeNote?.actionItems?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('synthesis')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'synthesis' ? 'text-white border-b-2 border-blue-500' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Synthesis
            </button>
          </div>

          {/* Tab Content Area */}
          <div className="flex-1 overflow-y-auto min-h-[280px] text-xs">
            
            {/* Loading / Streaming State */}
            {isProcessing && streamingDelta ? (
              <div className="markdown-prose p-1">
                <div dangerouslySetInnerHTML={{ __html: renderSanitizedMarkdown(streamingDelta) }} />
                <span className="inline-block w-1.5 h-3.5 bg-blue-500 ml-1 animate-pulse" />
              </div>
            ) : isProcessing ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 py-16 text-zinc-400">
                <RotateCw className="w-6 h-6 text-blue-500 animate-spin" />
                <span className="text-xs font-mono">Processing inference...</span>
              </div>
            ) : activeTab === 'summary' ? (
              /* Safe Markdown Rendered Summary */
              currentSummaryText ? (
                <div className="flex flex-col gap-3">
                  <div 
                    className="markdown-prose p-1"
                    dangerouslySetInnerHTML={{ __html: renderSanitizedMarkdown(currentSummaryText) }}
                  />
                  
                  {/* Summary Control Bar: Copy, Regenerate, Provenance */}
                  <div className="pt-2 border-t border-[#27272a] flex items-center justify-between text-xs text-zinc-400">
                    <span className="text-[11px] font-mono">
                      {activeNote?.lastExecutionSource === 'on-device' ? '⚡ Local Nano' : '☁️ Cloud Gemini'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerAction('summary')}
                        className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                        title="Regenerate Summary"
                      >
                        <RotateCw className="w-3 h-3 text-zinc-400" />
                        <span>Regenerate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(currentSummaryText)}
                        className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                        title="Copy Summary"
                      >
                        {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-zinc-500 text-center py-16 text-xs flex flex-col items-center gap-2">
                  <FileText className="w-8 h-8 opacity-30" />
                  <p>Click 'Summarize' above to generate a summary.</p>
                </div>
              )
            ) : activeTab === 'actions' ? (
              /* Structured Action Items Checklist */
              activeNote?.actionItems && activeNote.actionItems.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {activeNote.actionItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleActionItem(item.id)}
                      className={`p-2.5 rounded border flex items-start gap-2.5 transition cursor-pointer text-xs ${
                        item.completed 
                          ? 'bg-[#12131a] border-[#22242e] text-zinc-500 line-through' 
                          : 'bg-[#161720] border-[#27272a] hover:border-[#383a47] text-zinc-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => {}}
                        className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-800 border-zinc-700 text-blue-500 cursor-pointer"
                      />
                      <div className="flex-1 leading-snug">
                        <span>{item.text}</span>
                        <span className={`ml-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                          item.priority === 'HIGH' ? 'bg-red-950/50 text-red-300 border border-red-800/40' :
                          item.priority === 'MED' ? 'bg-amber-950/50 text-amber-300 border border-amber-800/40' :
                          'bg-zinc-800 text-zinc-400'
                        }`}>
                          {item.priority}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-[#27272a] flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => triggerAction('actions')}
                      className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3 text-zinc-400" />
                      <span>Re-extract</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(activeNote.actionItems?.map((a) => `[${a.completed ? 'x' : ' '}] ${a.text}`).join('\n') || '')}
                      className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-zinc-500 text-center py-16 text-xs flex flex-col items-center gap-2">
                  <CheckSquare className="w-8 h-8 opacity-30" />
                  <p>Click 'Actions' above to extract task items.</p>
                </div>
              )
            ) : activeTab === 'synthesis' ? (
              /* Safe Markdown Rendered Synthesis */
              currentSynthesisText ? (
                <div className="flex flex-col gap-3">
                  <div 
                    className="markdown-prose p-1"
                    dangerouslySetInnerHTML={{ __html: renderSanitizedMarkdown(currentSynthesisText) }}
                  />

                  <div className="pt-2 border-t border-[#27272a] flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => triggerAction('synthesis')}
                      className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3 text-zinc-400" />
                      <span>Regenerate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(currentSynthesisText)}
                      className="btn-secondary px-2.5 py-1 rounded text-xs flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-zinc-500 text-center py-16 text-xs flex flex-col items-center gap-2">
                  <BrainCircuit className="w-8 h-8 opacity-30" />
                  <p>Click 'Synthesis' or select 2+ notes on the left for cross-document reasoning.</p>
                </div>
              )
            ) : null}

          </div>

        </section>

      </div>

      {/* 4. PRE-SEND CLOUD CONFIRMATION MODAL */}
      {pendingCloudNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="max-w-md w-full rounded-lg bg-[#14151e] border border-[#27272a] p-5 shadow-2xl flex flex-col gap-3 text-zinc-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-blue-950/60 text-blue-400 flex items-center justify-center border border-blue-800/40">
                <Cloud className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Cloud Inference Notice</h3>
                <p className="text-xs text-zinc-400">Confirmation required before network transfer</p>
              </div>
            </div>

            <div className="p-3 rounded bg-[#181924] border border-[#27272a] text-xs text-zinc-300 leading-relaxed flex flex-col gap-1.5">
              <div className="text-white font-medium flex items-center gap-1.5 text-amber-300">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Reason cloud is needed:</span>
              </div>
              <p className="text-zinc-400 pl-5">{pendingCloudNotice.reason}</p>
              <div className="border-t border-[#27272a] pt-1.5 text-[11px] text-zinc-500">
                In Auto mode, your explicit approval is required before note text is sent over the network to Google Cloud Gemini.
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberCloudChoice}
                onChange={(e) => setRememberCloudChoice(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-zinc-800 border-zinc-700 text-blue-500 cursor-pointer"
              />
              <span>Remember my choice for this session</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#27272a]">
              <button
                type="button"
                onClick={() => setPendingCloudNotice(null)}
                className="btn-secondary px-3 py-1.5 rounded text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCloudNotice}
                className="btn-primary px-3 py-1.5 rounded text-xs text-white cursor-pointer"
              >
                Send to Cloud & Run
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
