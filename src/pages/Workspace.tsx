import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  const [engineStatus, setEngineStatus] = useState<string | null>(null);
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

  // Excel-like adjustable column widths (manual drag resizer)
  const containerRef = useRef<HTMLDivElement>(null);
  const [libraryWidth, setLibraryWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cortexnote_pane_library_width');
      if (saved) {
        const num = parseInt(saved, 10);
        if (!isNaN(num) && num >= 180 && num <= 460) return num;
      }
    }
    return 280; // default width for library (px)
  });

  const [insightsWidth, setInsightsWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cortexnote_pane_insights_width');
      if (saved) {
        const num = parseInt(saved, 10);
        if (!isNaN(num) && num >= 260 && num <= 560) return num;
      }
    }
    return 360; // default width for AI insights (px)
  });

  const [isDraggingLeft, setIsDraggingLeft] = useState(false);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' ? window.innerWidth >= 768 : true);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingLeft && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const newWidth = Math.min(Math.max(e.clientX - rect.left, 180), 460);
        setLibraryWidth(newWidth);
        localStorage.setItem('cortexnote_pane_library_width', newWidth.toString());
      } else if (isDraggingRight && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const newWidth = Math.min(Math.max(rect.right - e.clientX, 260), 560);
        setInsightsWidth(newWidth);
        localStorage.setItem('cortexnote_pane_insights_width', newWidth.toString());
      }
    };

    const handleMouseUp = () => {
      setIsDraggingLeft(false);
      setIsDraggingRight(false);
    };

    if (isDraggingLeft || isDraggingRight) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDraggingLeft, isDraggingRight]);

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
    setNotes((prev) => [newNote, ...prev]);
    setSaveResult(res);
    setActiveNoteId(newNote.id);
    setMobileTab('editor');
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(user.uid, noteId, { privacyMode });
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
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
        : (user.isLocalOnlyFallback ? 'Demo notes loaded locally' : 'Demo notes synced to Cloud Firestore'),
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
      handleExecuteAction(notice.action, true);
    } else if (notice.type === 'multi') {
      handleMultiNoteSynthesis(true);
    }
  };

  // Run AI Action and persist result
  const handleExecuteAction = async (
    action: 'summary' | 'actions' | 'tags' | 'synthesis',
    cloudApprovedParam = false
  ) => {
    if (!activeNote || !activeNote.content.trim() || isProcessing) return;

    const isCloudApproved = sessionCloudApproved || cloudApprovedParam;

    setIsProcessing(true);
    setEngineStatus('Preparing AI model...');
    setStreamingDelta('');
    setTelemetry(null);
    setActionError(null);

    const onToken = (_token: string, full: string) => {
      setStreamingDelta(full);
    };

    const actionCallbacks = {
      onToken,
      onStatusChange: (status: string) => setEngineStatus(status),
      onDownloadProgress: (progress: number) => {
        setEngineStatus(`Downloading on-device model weights (${Math.round(progress * 100)}%)...`);
      },
    };

    try {
      if (action === 'summary') {
        setActiveTab('summary');
        const res = await summarizeNote(activeNote.content, {
          privacyMode,
          cloudApproved: isCloudApproved,
          callbacks: actionCallbacks,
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
          cloudApproved: isCloudApproved,
          callbacks: actionCallbacks,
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
          cloudApproved: isCloudApproved,
          callbacks: actionCallbacks,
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
          cloudApproved: isCloudApproved,
          callbacks: actionCallbacks,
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
      setEngineStatus(null);
      setStreamingDelta('');
    }
  };

  // Multi-Note Cloud Synthesis
  const handleMultiNoteSynthesis = async (_cloudApprovedParam = false) => {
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
  const progressPercent = Math.min(100, Math.round((charCount / config.maxLocalCharLimit) * 100));

  const currentSummaryText = activeNote?.summary || '';
  const currentSynthesisText = multiSynthesisOutput || activeNote?.deepSynthesis || '';

  return (
    <div className="w-full relative rounded-3xl border border-white/10 bg-[#08080C]/90 backdrop-blur-2xl shadow-[0_30px_100px_rgba(0,0,0,0.9)] overflow-hidden">
      
      {/* Background Multi-Stage Violet & Magenta Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] bg-gradient-to-tr from-[#8C45FF]/18 via-[#D438FF]/12 to-[#371866]/20 rounded-full blur-[140px] pointer-events-none" />

      {/* 1. STUDIO TOP BAR (Framer AI Obsidian Glass Styling) */}
      <header className="relative z-20 px-4 sm:px-6 py-4 border-b border-white/10 bg-black/40 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 shrink-0">
        
        {/* Left: Brand Squircle & Nano Badge */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#8C45FF] to-[#D438FF] flex items-center justify-center text-white shadow-[0_0_15px_rgba(140,69,255,0.4)]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-white font-exchange">
                CortexNote
              </span>
              <span 
                className={`hidden md:inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  nanoCaps.available 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-white/[0.04] text-white/50 border-white/10'
                }`}
                title={nanoCaps.details}
              >
                {nanoCaps.available ? '● Gemini Nano Ready' : '○ Nano Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Center: 3 Privacy Modes Selector (Glowing Obsidian Capsule) */}
        <div className="flex items-center bg-black/60 p-0.5 rounded-full border border-white/10 text-xs shadow-inner">
          <button
            type="button"
            onClick={() => handleModeChange('local-only')}
            className={`px-3 py-1 rounded-full font-medium transition cursor-pointer text-xs ${
              privacyMode === 'local-only'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'text-white/50 hover:text-white'
            }`}
            title="Zero network egress: Cloud sync and Cloud AI disabled"
          >
            Local only
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('on-device-ai')}
            className={`px-3 py-1 rounded-full font-medium transition cursor-pointer text-xs ${
              privacyMode === 'on-device-ai'
                ? 'bg-gradient-to-r from-[#8C45FF] to-[#D438FF] text-white shadow-[0_0_15px_rgba(140,69,255,0.4)]'
                : 'text-white/50 hover:text-white'
            }`}
            title="Gemini Nano on-device AI only; notes sync to Cloud Firestore"
          >
            On-device AI
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('auto')}
            className={`px-3 py-1 rounded-full font-medium transition cursor-pointer text-xs ${
              privacyMode === 'auto'
                ? 'bg-gradient-to-r from-[#8C45FF] to-[#D438FF] text-white shadow-[0_0_15px_rgba(140,69,255,0.4)]'
                : 'text-white/50 hover:text-white'
            }`}
            title="On-device first; prompts for cloud confirmation when required"
          >
            Auto
          </button>
        </div>

        {/* Right: Real Save/Sync Status & Account */}
        <div className="flex items-center gap-3 shrink-0 text-xs">
          
          {/* Real Save/Sync State Badge */}
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px]" title={saveResult.message}>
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
              <span className="inline-flex items-center gap-1.5 text-white/50">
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
                className="framer-btn-secondary px-3 py-1 rounded-full text-xs flex items-center gap-1.5 cursor-pointer text-white/80 hover:text-white"
                title="Sign in with Google"
              >
                <LogIn className="w-3.5 h-3.5 text-[#D438FF]" />
                <span className="hidden md:inline">Sign In</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-white/80 font-medium truncate max-w-[100px] text-xs">
                {user.displayName || user.email || 'User'}
              </span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-white/40 hover:text-white p-1"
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
            className="framer-btn-secondary p-1.5 rounded-full text-white/70 hover:text-white transition cursor-pointer"
            title="Remote Config Limits"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          {/* Diagnostics trigger */}
          {onOpenDiagnostics && (
            <button
              type="button"
              onClick={onOpenDiagnostics}
              className="framer-btn-secondary p-1.5 rounded-full text-white/70 hover:text-white transition cursor-pointer"
              title="Hardware & Nano Diagnostics"
            >
              <Activity className="w-3.5 h-3.5 text-purple-400" />
            </button>
          )}

        </div>
      </header>

      {/* 2. AUTH / PRIVACY STATE BANNER */}
      {user.authError && (
        <div className="relative z-10 px-4 py-2 bg-amber-950/40 border-b border-amber-500/20 text-amber-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{user.authError}</span>
          </div>
          <span className="font-mono text-[11px] text-amber-400/90">Local storage active</span>
        </div>
      )}

      {privacyMode === 'local-only' && (
        <div className="relative z-10 px-4 py-1.5 bg-emerald-950/40 border-b border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2 font-mono">
          <Shield className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>Local-only mode: Zero network egress. Cloud sync and Cloud inference are completely disabled.</span>
        </div>
      )}

      {/* MOBILE TAB SWITCHER (< 768px) */}
      <div className="relative z-10 md:hidden flex items-center border-b border-white/10 bg-black/60 text-xs">
        <button
          type="button"
          onClick={() => setMobileTab('library')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'library' ? 'border-[#8C45FF] text-white' : 'border-transparent text-white/40'
          }`}
        >
          Notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('editor')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'editor' ? 'border-[#8C45FF] text-white' : 'border-transparent text-white/40'
          }`}
        >
          Editor
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('insights')}
          className={`flex-1 py-2.5 text-center font-medium border-b-2 transition ${
            mobileTab === 'insights' ? 'border-[#8C45FF] text-white' : 'border-transparent text-white/40'
          }`}
        >
          AI Insights
        </button>
      </div>

      {/* 3. THREE-PANE BODY WORKSPACE (Glassmorphic Obsidian Panes - Adjustable Widths) */}
      <div 
        ref={containerRef}
        className="relative z-10 flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden"
      >
        
        {/* PANE 1: NOTE LIBRARY (Left Pane - Resizable) */}
        <aside 
          style={{ width: isDesktop ? `${libraryWidth}px` : undefined }}
          className={`${mobileTab === 'library' ? 'flex w-full' : 'hidden'} md:flex shrink-0 border-r border-white/10 bg-black/35 backdrop-blur-md p-3 sm:p-4 flex-col gap-3 overflow-y-auto`}
        >
          
          {/* Header & New Note */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/50 font-mono">
              Notes ({notes.length})
            </span>
            <button
              type="button"
              onClick={handleCreateNewNote}
              className="framer-btn-primary p-1.5 rounded-lg text-white transition cursor-pointer"
              title="Create new note"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search notes or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder:text-white/30 outline-none focus:border-[#8C45FF]"
            />
          </div>

          {/* Tag Filter Pills */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`px-2 py-0.5 rounded-full text-xs transition cursor-pointer ${
                  !selectedTag ? 'bg-white/20 text-white font-medium' : 'bg-white/[0.04] text-white/50 hover:text-white'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-2 py-0.5 rounded-full text-xs transition cursor-pointer shrink-0 ${
                    selectedTag === tag ? 'bg-[#8C45FF] text-white font-medium' : 'bg-white/[0.04] text-white/50 hover:text-white'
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
              <div className="py-12 text-center text-white/40 text-xs flex flex-col items-center gap-2">
                <FileText className="w-8 h-8 opacity-30" />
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
                    className={`group p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1 text-left relative ${
                      isActive 
                        ? 'bg-white/[0.08] border-[#8C45FF]/60 shadow-[0_0_15px_rgba(140,69,255,0.18)]' 
                        : 'bg-white/[0.02] border-white/5 hover:border-white/15 hover:bg-white/[0.04]'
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
                          className="w-3.5 h-3.5 rounded bg-black/60 border-white/20 text-[#8C45FF] cursor-pointer"
                          title="Select for cross-document synthesis"
                        />
                        <span className="font-semibold text-xs text-white truncate font-exchange">
                          {note.title || 'Untitled Note'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {note.lastExecutionSource && (
                          <span 
                            className={`w-2 h-2 rounded-full ${note.lastExecutionSource === 'on-device' ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                            title={`Last executed on: ${note.lastExecutionSource}`}
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNote(note.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-white/40 hover:text-rose-400 transition"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-white/50 line-clamp-2 leading-relaxed font-sans">
                      {note.content || 'Empty note...'}
                    </p>

                    <div className="flex items-center gap-1 text-[10px] text-white/40 flex-wrap">
                      {note.tags.slice(0, 3).map((t) => (
                        <span key={t} className="px-1.5 py-0.5 bg-white/[0.04] rounded">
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
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleSeedDemos}
              className="framer-btn-secondary w-full py-2 px-3 rounded-xl text-xs text-white/80 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Load 3 Demo Notes</span>
            </button>

            {selectedNoteIds.length >= 2 && (
              <button
                type="button"
                onClick={triggerMultiSynthesis}
                disabled={isMultiSynthesizing}
                className="framer-btn-primary w-full py-2 px-3 rounded-xl text-xs text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Synthesize {selectedNoteIds.length} Selected</span>
              </button>
            )}
          </div>

        </aside>

        {/* RESIZABLE DIVIDER 1 (Left / Center - Drag to adjust width) */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => setIsDraggingLeft(true)}
          onDoubleClick={() => {
            setLibraryWidth(280);
            localStorage.setItem('cortexnote_pane_library_width', '280');
          }}
          className="hidden md:flex w-2.5 -mx-1.5 z-20 cursor-col-resize items-center justify-center group transition-colors relative shrink-0 select-none"
          title="Drag to resize column (Double-click to reset)"
        >
          <div className={`w-[1px] h-full ${isDraggingLeft ? 'bg-[#8C45FF] shadow-[0_0_8px_#8C45FF]' : 'bg-white/10 group-hover:bg-[#8C45FF]/70'} transition-colors`} />
          <div className={`absolute w-3.5 h-8 rounded-full border border-white/20 bg-black/90 flex items-center justify-center opacity-0 group-hover:opacity-100 ${isDraggingLeft ? 'opacity-100 bg-[#8C45FF]/40 border-[#8C45FF]' : ''} transition-opacity pointer-events-none shadow-lg`}>
            <div className="flex flex-col gap-0.5 items-center">
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
            </div>
          </div>
        </div>

        {/* PANE 2: CENTER NOTE EDITOR (Middle Pane - Flexible) */}
        <main className={`${mobileTab === 'editor' ? 'flex w-full' : 'hidden'} md:flex flex-1 min-w-[280px] border-r border-white/10 bg-black/20 backdrop-blur-md p-4 sm:p-5 flex-col gap-3 overflow-y-auto`}>
          {activeNote ? (
            <>
              {/* Note Title Input */}
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => handleUpdateNote({ title: e.target.value })}
                placeholder="Note Title..."
                className="w-full bg-transparent text-xl font-bold font-serif text-white outline-none border-b border-transparent focus:border-white/20 pb-1"
              />

              {/* Tags Bar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <TagIcon className="w-3 h-3 text-purple-400 shrink-0" />
                {activeNote.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-white/[0.06] text-white/70 text-[11px] font-mono">
                    {t}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => triggerAction('tags')}
                  disabled={isProcessing}
                  className="text-[10px] text-purple-300 hover:text-white px-2 py-0.5 rounded bg-[#8C45FF]/10 border border-[#8C45FF]/20 cursor-pointer disabled:opacity-50"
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
                className="flex-1 w-full bg-transparent text-white text-sm sm:text-base leading-relaxed outline-none resize-none placeholder:text-white/25 font-sans"
              />

              {/* Bottom Threshold Progress Bar (Image 2 style) */}
              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${isOverThreshold ? 'text-cyan-400' : 'text-emerald-400'}`}>
                    {charCount.toLocaleString()}
                  </span>
                  <span className="text-white/30">/</span>
                  <span className="text-white/50">{config.maxLocalCharLimit.toLocaleString()} chars</span>
                  <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden ml-1">
                    <div 
                      className={`h-full transition-all duration-300 ${isOverThreshold ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'}`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  isOverThreshold 
                    ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' 
                    : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                }`}>
                  {isOverThreshold ? 'Cloud Target' : 'Local Target'}
                </span>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-white/40 py-24 gap-2">
              <FileText className="w-10 h-10 opacity-30" />
              <p className="text-xs">Select or create a note to start editing.</p>
            </div>
          )}
        </main>

        {/* RESIZABLE DIVIDER 2 (Center / Right - Drag to adjust width) */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={() => setIsDraggingRight(true)}
          onDoubleClick={() => {
            setInsightsWidth(360);
            localStorage.setItem('cortexnote_pane_insights_width', '360');
          }}
          className="hidden md:flex w-2.5 -mx-1.5 z-20 cursor-col-resize items-center justify-center group transition-colors relative shrink-0 select-none"
          title="Drag to resize column (Double-click to reset)"
        >
          <div className={`w-[1px] h-full ${isDraggingRight ? 'bg-[#8C45FF] shadow-[0_0_8px_#8C45FF]' : 'bg-white/10 group-hover:bg-[#8C45FF]/70'} transition-colors`} />
          <div className={`absolute w-3.5 h-8 rounded-full border border-white/20 bg-black/90 flex items-center justify-center opacity-0 group-hover:opacity-100 ${isDraggingRight ? 'opacity-100 bg-[#8C45FF]/40 border-[#8C45FF]' : ''} transition-opacity pointer-events-none shadow-lg`}>
            <div className="flex flex-col gap-0.5 items-center">
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
              <div className="w-1 h-0.5 bg-white/70 rounded-full" />
            </div>
          </div>
        </div>

        {/* PANE 3: AI INSIGHTS & SUMMARY PANEL (Right Pane - Resizable) */}
        <section 
          style={{ width: isDesktop ? `${insightsWidth}px` : undefined }}
          className={`${mobileTab === 'insights' ? 'flex w-full' : 'hidden'} md:flex shrink-0 min-w-[260px] bg-black/40 backdrop-blur-md p-4 sm:p-5 flex-col gap-3.5 overflow-y-auto overflow-x-hidden`}
        >
          
          {/* Action Trigger Matrix */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => triggerAction('summary')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="framer-btn-secondary py-2 px-1 rounded-xl text-xs text-white/90 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-medium text-xs">Summarize</span>
            </button>

            <button
              type="button"
              onClick={() => triggerAction('actions')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="framer-btn-secondary py-2 px-1 rounded-xl text-xs text-white/90 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <CheckSquare className="w-3.5 h-3.5 text-purple-400" />
              <span className="font-medium text-xs">Actions</span>
            </button>

            <button
              type="button"
              onClick={() => triggerAction('synthesis')}
              disabled={isProcessing || !activeNote?.content.trim()}
              className="framer-btn-primary py-2 px-1 rounded-xl text-xs text-white flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40 shadow-md"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-white" />
              <span className="font-medium text-xs">Synthesis</span>
            </button>
          </div>

          {/* Action Error Banner */}
          {actionError && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex flex-col gap-2 min-w-0 max-w-full">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                <div className="flex-1 leading-snug break-all break-words min-w-0">{actionError}</div>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="text-white/40 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {(actionError.includes('401') || actionError.includes('App Check') || actionError.includes('gemini-2.0')) && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="self-start text-[11px] font-semibold text-purple-300 hover:text-white px-2.5 py-1 rounded-lg bg-[#8C45FF]/20 border border-[#8C45FF]/40 cursor-pointer flex items-center gap-1.5 transition"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Update to latest build (Hard Reload)</span>
                </button>
              )}
            </div>
          )}

          {/* Real Provenance & Telemetry Bar */}
          {telemetry && (
            <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col gap-1.5 text-xs shadow-inner">
              <div className="flex items-center justify-between">
                {telemetry.executionSource === 'on-device' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(52,211,153,0.2)]">
                    <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
                    ⚡ Summarised on-device
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8C45FF]/20 text-purple-200 border border-[#8C45FF]/40 shadow-[0_0_10px_rgba(140,69,255,0.25)]">
                    <Cloud className="w-3 h-3 text-[#D438FF]" />
                    ☁️ Summarised in the cloud
                  </span>
                )}
                <span className="font-mono text-[10px] text-white/60">
                  TTFT: {telemetry.timeToFirstTokenMs}ms • Latency: {telemetry.totalLatencyMs}ms
                </span>
              </div>
              <div className="text-[10px] text-white/50 leading-relaxed truncate" title={telemetry.reason}>
                {telemetry.reason}
              </div>
            </div>
          )}

          {/* Tab Selector */}
          <div className="flex items-center border-b border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'summary' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
              }`}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'actions' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
              }`}
            >
              Actions ({activeNote?.actionItems?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('synthesis')}
              className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                activeTab === 'synthesis' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
              }`}
            >
              Synthesis
            </button>
          </div>

          {/* Tab Content Area */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-[280px] min-w-0 text-xs">
            
            {/* Loading / Streaming State */}
            {isProcessing && streamingDelta ? (
              <div className="markdown-prose p-1 break-words max-w-full overflow-x-hidden">
                <div dangerouslySetInnerHTML={{ __html: renderSanitizedMarkdown(streamingDelta) }} />
                <span className="inline-block w-1.5 h-3.5 bg-[#8C45FF] ml-1 animate-pulse" />
              </div>
            ) : isProcessing ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 py-16 text-white/50">
                <div className="w-6 h-6 border-2 border-[#8C45FF] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-mono">{engineStatus || 'Processing inference...'}</span>
              </div>
            ) : activeTab === 'summary' ? (
              /* Safe Markdown Rendered Summary */
              currentSummaryText ? (
                <div className="flex flex-col gap-3">
                  <div 
                    className="markdown-prose p-1 break-words max-w-full overflow-x-hidden"
                    dangerouslySetInnerHTML={{ __html: renderSanitizedMarkdown(currentSummaryText) }}
                  />
                  
                  {/* Summary Control Bar: Copy, Regenerate, Provenance */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
                    <span className="text-[11px] font-mono">
                      {activeNote?.lastExecutionSource === 'on-device' 
                        ? '⚡ Local Nano' 
                        : activeNote?.lastExecutionSource === 'cloud' 
                          ? '☁️ Cloud Gemini' 
                          : 'Sample output (pre-seeded)'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerAction('summary')}
                        className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                        title="Regenerate Summary"
                      >
                        <RotateCw className="w-3 h-3 text-purple-400" />
                        <span>Regenerate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(currentSummaryText)}
                        className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                        title="Copy Summary"
                      >
                        {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-white/40 text-center py-16 text-xs flex flex-col items-center gap-2">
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
                      className={`p-2.5 rounded-xl border flex items-start gap-2.5 transition cursor-pointer text-xs ${
                        item.completed 
                          ? 'bg-white/[0.02] border-white/5 text-white/30 line-through' 
                          : 'bg-white/[0.04] border-white/10 hover:border-white/20 text-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => {}}
                        className="mt-0.5 w-3.5 h-3.5 rounded bg-black/60 border-white/20 text-[#8C45FF] cursor-pointer"
                      />
                      <div className="flex-1 leading-snug">
                        <span>{item.text}</span>
                        <span className={`ml-2 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase ${
                          item.priority === 'HIGH' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                          item.priority === 'MED' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          'bg-blue-500/20 text-blue-300'
                        }`}>
                          {item.priority}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => triggerAction('actions')}
                      className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3 text-purple-400" />
                      <span>Re-extract</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(activeNote.actionItems?.map((a) => `[${a.completed ? 'x' : ' '}] ${a.text}`).join('\n') || '')}
                      className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-white/40 text-center py-16 text-xs flex flex-col items-center gap-2">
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

                  <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => triggerAction('synthesis')}
                      className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3 text-purple-400" />
                      <span>Regenerate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(currentSynthesisText)}
                      className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-white/40 text-center py-16 text-xs flex flex-col items-center gap-2">
                  <BrainCircuit className="w-8 h-8 opacity-30" />
                  <p>Click 'Synthesis' or select 2+ notes on the left for cross-document reasoning.</p>
                </div>
              )
            ) : null}

          </div>

        </section>

      </div>

      {/* 4. PRE-SEND CLOUD CONFIRMATION MODAL (Obsidian Glass) */}
      {pendingCloudNotice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="max-w-md w-full rounded-2xl bg-[#0e0c18] border border-white/15 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] flex flex-col gap-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#8C45FF]/30 to-[#D438FF]/30 text-purple-300 flex items-center justify-center border border-[#8C45FF]/40 shadow-[0_0_15px_rgba(140,69,255,0.3)]">
                <Cloud className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Cloud Inference Notice</h3>
                <p className="text-xs text-white/50">Confirmation required before network transfer</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white/80 leading-relaxed flex flex-col gap-2">
              <div className="text-white font-medium flex items-center gap-1.5 text-amber-300">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Reason cloud is needed:</span>
              </div>
              <p className="text-white/60 pl-5">{pendingCloudNotice.reason}</p>
              <div className="border-t border-white/5 pt-2 text-[11px] text-white/40">
                In Auto mode, your explicit approval is required before note text is sent over the network to Google Cloud Gemini.
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-white/70 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberCloudChoice}
                onChange={(e) => setRememberCloudChoice(e.target.checked)}
                className="w-4 h-4 rounded bg-black/60 border-white/20 text-[#8C45FF] cursor-pointer"
              />
              <span>Remember my choice for this session</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setPendingCloudNotice(null)}
                className="framer-btn-secondary px-3.5 py-1.5 rounded-xl text-xs text-white/70 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCloudNotice}
                className="framer-btn-primary px-3.5 py-1.5 rounded-xl text-xs text-white cursor-pointer shadow-lg"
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
