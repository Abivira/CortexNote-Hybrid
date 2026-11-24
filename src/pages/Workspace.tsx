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
  Sliders,
  CheckCircle2
} from 'lucide-react';
import { 
  type Note, 
  type ActionItem, 
  subscribeToNotes, 
  saveNote, 
  deleteNote, 
  seedDemoNotes, 
  multiNoteSynthesize 
} from '../services/notesService';
import { 
  summarizeNote, 
  extractActionItems, 
  generateTags, 
  deepSynthesize 
} from '../services/ai/noteActions';
import { 
  getHybridConfig, 
  type RoutingOverride, 
  type ExecutionMetadata 
} from '../services/ai/hybridEngine';
import { type UserProfile } from '../services/auth';

interface WorkspaceProps {
  user: UserProfile;
  onIncrementOnDevice: () => void;
  onIncrementCloud: () => void;
  onOpenRemoteConfig: () => void;
}

export const Workspace: React.FC<WorkspaceProps> = ({
  user,
  onIncrementOnDevice,
  onIncrementCloud,
  onOpenRemoteConfig,
}) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [isMultiSynthesizing, setIsMultiSynthesizing] = useState(false);
  const [multiSynthesisOutput, setMultiSynthesisOutput] = useState<string | null>(null);
  
  // AI execution state
  const [activeTab, setActiveTab] = useState<'summary' | 'actions' | 'synthesis'>('summary');
  const [overrideMode, setOverrideMode] = useState<RoutingOverride>('auto');
  const [isProcessing, setIsProcessing] = useState(false);
  const [streamingDelta, setStreamingDelta] = useState('');
  const [telemetry, setTelemetry] = useState<ExecutionMetadata | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'synced'>('synced');
  const [isCopied, setIsCopied] = useState(false);
  const [config] = useState(getHybridConfig());

  // Subscribe to real-time notes
  useEffect(() => {
    const unsubscribe = subscribeToNotes(user.uid, (loadedNotes) => {
      setNotes(loadedNotes);
      if (loadedNotes.length > 0 && !activeNoteId) {
        setActiveNoteId(loadedNotes[0].id);
      }
    });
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
    setSaveStatus('saving');
    const updated: Note = {
      ...activeNote,
      ...updatedFields,
      updatedAt: Date.now(),
    };

    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    await saveNote(user.uid, updated);
    setTimeout(() => setSaveStatus('synced'), 400);
  };

  const handleCreateNewNote = async () => {
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: 'Untitled Research Draft',
      content: '',
      tags: ['#Draft'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveNote(user.uid, newNote);
    setActiveNoteId(newNote.id);
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(user.uid, noteId);
    if (activeNoteId === noteId) {
      const remaining = notes.filter((n) => n.id !== noteId);
      setActiveNoteId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const handleSeedDemos = async () => {
    const seeded = await seedDemoNotes(user.uid);
    setNotes(seeded);
    if (seeded.length > 0) setActiveNoteId(seeded[0].id);
  };

  // Toggle action item completed checkbox
  const handleToggleActionItem = async (itemId: string) => {
    if (!activeNote || !activeNote.actionItems) return;
    const updatedItems = activeNote.actionItems.map((item) => 
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    await handleUpdateNote({ actionItems: updatedItems });
  };

  // Run AI Action and persist result
  const handleExecuteAction = async (action: 'summary' | 'actions' | 'tags' | 'synthesis') => {
    if (!activeNote || !activeNote.content.trim() || isProcessing) return;

    setIsProcessing(true);
    setStreamingDelta('');
    setTelemetry(null);

    const onToken = (_token: string, full: string) => {
      setStreamingDelta(full);
    };

    try {
      if (action === 'summary') {
        setActiveTab('summary');
        const res = await summarizeNote(activeNote.content, {
          routingOverride: overrideMode,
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
          routingOverride: overrideMode,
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
          routingOverride: overrideMode,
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
          routingOverride: overrideMode,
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

    const targetNotes = notes.filter((n) => selectedNoteIds.includes(n.id));
    try {
      const res = await multiNoteSynthesize(targetNotes, (_tok, full) => {
        setMultiSynthesisOutput(full);
      });
      onIncrementCloud();
      setTelemetry(res.metadata);
      setActiveTab('synthesis');
    } catch (err) {
      setMultiSynthesisOutput(`Multi-note reasoning note: ${err instanceof Error ? err.message : String(err)}`);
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

  return (
    <div id="workbench" className="w-full relative">
      {/* Background Multi-Stage Violet & Magenta Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[800px] bg-gradient-to-tr from-[#8C45FF]/25 via-[#D438FF]/20 to-[#371866]/35 rounded-full blur-[140px] pointer-events-none" />

      {/* 3-Pane Research Studio Frame */}
      <div className="relative z-10 rounded-3xl border border-white/10 bg-[#08080C]/95 backdrop-blur-2xl shadow-[0_30px_100px_rgba(0,0,0,0.9)] overflow-hidden">
        
        {/* Top Studio Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#8C45FF] to-[#D438FF] flex items-center justify-center text-white shadow-[0_0_15px_rgba(140,69,255,0.4)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-white font-exchange">
                  CortexNote Research Studio
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Firestore LocalCache Active
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {/* Auto-save indicator */}
            <div className="flex items-center gap-1.5 text-white/50 font-mono text-[11px]">
              {saveStatus === 'saving' ? (
                <>
                  <Clock className="w-3.5 h-3.5 animate-spin text-purple-400" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Synced offline & cloud</span>
                </>
              )}
            </div>

            {/* Remote Config Inspector Trigger */}
            <button
              onClick={onOpenRemoteConfig}
              className="framer-btn-secondary px-3 py-1.5 rounded-full text-white/80 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Remote Config ({config.maxLocalCharLimit}c)</span>
            </button>
          </div>
        </div>

        {/* 3-Pane Body Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[640px]">
          
          {/* PANE 1: Left Sidebar / Note Library (col-span-3) */}
          <div className="md:col-span-3 border-r border-white/10 p-4 flex flex-col gap-3 bg-black/30">
            
            {/* Header & New Note Button */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/50 font-mono">
                Library ({notes.length})
              </span>
              <button
                onClick={handleCreateNewNote}
                className="framer-btn-primary p-1.5 rounded-lg text-white hover:opacity-90 transition cursor-pointer"
                title="New Note"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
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
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
                <button
                  onClick={() => setSelectedTag(null)}
                  className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
                    !selectedTag ? 'bg-white/20 text-white font-medium' : 'bg-white/[0.04] text-white/50 hover:text-white'
                  }`}
                >
                  All
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                    className={`px-2 py-0.5 rounded-full transition cursor-pointer shrink-0 ${
                      selectedTag === tag ? 'bg-[#8C45FF] text-white font-medium' : 'bg-white/[0.04] text-white/50 hover:text-white'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}

            {/* Notes List */}
            <div className="flex-1 overflow-y-auto flex flex-col gap-2 max-h-[380px] pr-1">
              {filteredNotes.map((note) => {
                const isActive = note.id === activeNoteId;
                const isSelectedForMulti = selectedNoteIds.includes(note.id);

                return (
                  <div
                    key={note.id}
                    onClick={() => setActiveNoteId(note.id)}
                    className={`group p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 relative ${
                      isActive 
                        ? 'bg-white/[0.08] border-[#8C45FF]/60 shadow-[0_0_15px_rgba(140,69,255,0.15)]' 
                        : 'bg-white/[0.02] border-white/5 hover:border-white/15 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 truncate">
                        {/* Multi-Select Checkbox for Multi-Note Synthesis */}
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
                          title="Select for Multi-Note Synthesis"
                        />
                        <span className="font-semibold text-xs text-white truncate font-exchange">
                          {note.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Source indicator dot */}
                        {note.lastExecutionSource && (
                          <span 
                            className={`w-2 h-2 rounded-full ${note.lastExecutionSource === 'on-device' ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                            title={`Last execution: ${note.lastExecutionSource}`}
                          />
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNote(note.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-white/40 hover:text-rose-400 transition"
                          title="Delete note"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-white/40 line-clamp-2 leading-relaxed">
                      {note.content || 'Empty note...'}
                    </p>

                    <div className="flex items-center gap-1 text-[10px] text-white/40 flex-wrap">
                      {note.tags.slice(0, 2).map((t) => (
                        <span key={t} className="px-1.5 py-0.2 bg-white/[0.04] rounded">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sidebar Bottom Actions */}
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              <button
                onClick={handleSeedDemos}
                className="framer-btn-secondary w-full py-2 px-3 rounded-xl text-xs text-white/80 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Seed 3 Demo Notes</span>
              </button>

              {/* Multi-Note Synthesis Button */}
              {selectedNoteIds.length >= 2 && (
                <button
                  onClick={handleMultiNoteSynthesis}
                  disabled={isMultiSynthesizing}
                  className="framer-btn-primary w-full py-2 px-3 rounded-xl text-xs text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span>Synthesize {selectedNoteIds.length} Selected Notes</span>
                </button>
              )}
            </div>

          </div>

          {/* PANE 2: Center Note Editor (col-span-5) */}
          <div className="md:col-span-5 border-r border-white/10 p-5 flex flex-col gap-4 bg-black/20">
            {activeNote ? (
              <>
                {/* Note Title Input */}
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => handleUpdateNote({ title: e.target.value })}
                  placeholder="Note Title..."
                  className="w-full bg-transparent text-xl font-bold font-exchange text-white outline-none border-b border-transparent focus:border-white/20 pb-1"
                />

                {/* Tags Editor */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <TagIcon className="w-3 h-3 text-purple-400 shrink-0" />
                  {activeNote.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-full bg-white/[0.06] text-white/70 text-[11px] font-mono">
                      {t}
                    </span>
                  ))}
                  <button
                    onClick={() => handleExecuteAction('tags')}
                    disabled={isProcessing}
                    className="text-[10px] text-purple-300 hover:text-white px-2 py-0.5 rounded bg-[#8C45FF]/10 border border-[#8C45FF]/20 cursor-pointer"
                  >
                    + Auto-tag with AI
                  </button>
                </div>

                {/* Main Content Textarea */}
                <textarea
                  value={activeNote.content}
                  onChange={(e) => handleUpdateNote({ content: e.target.value })}
                  rows={14}
                  placeholder="Capture meeting minutes, patient triage memos, research observations..."
                  className="flex-1 w-full bg-transparent text-white text-base leading-relaxed outline-none resize-none placeholder:text-white/20 font-exchange"
                />

                {/* Bottom Threshold Progress Bar */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold ${isOverThreshold ? 'text-cyan-400' : 'text-emerald-400'}`}>
                      {charCount.toLocaleString()}
                    </span>
                    <span className="text-white/30">/</span>
                    <span className="text-white/50">{config.maxLocalCharLimit.toLocaleString()}c</span>
                    <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden ml-1">
                      <div 
                        className={`h-full transition-all duration-300 ${isOverThreshold ? 'bg-cyan-400' : 'bg-emerald-400'}`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                    isOverThreshold 
                      ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' 
                      : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                  }`}>
                    {isOverThreshold ? 'Cloud Target' : 'Local Target'}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-white/40 py-24">
                <FileText className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs">Select or create a note to start editing.</p>
              </div>
            )}
          </div>

          {/* PANE 3: Right AI Insights & Telemetry Studio (col-span-4) */}
          <div className="md:col-span-4 p-5 flex flex-col gap-4 bg-black/40">
            
            {/* Mode Override Selector */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50 font-mono text-[11px]">Routing</span>
              <div className="flex items-center bg-black/60 p-0.5 rounded-full border border-white/10 text-[10px]">
                {(['auto', 'force-on-device', 'force-cloud'] as RoutingOverride[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOverrideMode(mode)}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition cursor-pointer capitalize ${
                      overrideMode === mode
                        ? 'bg-[#8C45FF] text-white shadow-sm'
                        : 'text-white/40 hover:text-white'
                    }`}
                  >
                    {mode === 'auto' ? 'Auto' : mode === 'force-on-device' ? 'Nano' : 'Cloud'}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Trigger Pills */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => handleExecuteAction('summary')}
                disabled={isProcessing || !activeNote?.content.trim()}
                className="framer-btn-secondary py-2 px-1 rounded-xl text-xs text-white/90 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px]">Summarize</span>
              </button>

              <button
                onClick={() => handleExecuteAction('actions')}
                disabled={isProcessing || !activeNote?.content.trim()}
                className="framer-btn-secondary py-2 px-1 rounded-xl text-xs text-white/90 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <CheckSquare className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-[11px]">Actions</span>
              </button>

              <button
                onClick={() => handleExecuteAction('synthesis')}
                disabled={isProcessing || !activeNote?.content.trim()}
                className="framer-btn-primary py-2 px-1 rounded-xl text-xs text-white flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40 shadow-md"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-white" />
                <span className="text-[11px]">Synthesis</span>
              </button>
            </div>

            {/* Execution Telemetry Badge Bar */}
            {telemetry && (
              <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between">
                  {telemetry.executionSource === 'on-device' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
                      ⚡ Gemini Nano 4 (Local)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8C45FF]/20 text-purple-200 border border-[#8C45FF]/40">
                      <Cloud className="w-3 h-3 text-[#D438FF]" />
                      ☁️ Cloud Gemini (Vertex)
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-white/60">
                    TTFT: {telemetry.timeToFirstTokenMs}ms • {telemetry.totalLatencyMs}ms
                  </span>
                </div>
                <div className="text-[10px] text-white/50 leading-relaxed truncate">
                  {telemetry.reason}
                </div>
              </div>
            )}

            {/* Tabs Selector for Insights Pane */}
            <div className="flex items-center border-b border-white/10 text-xs">
              <button
                onClick={() => setActiveTab('summary')}
                className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                  activeTab === 'summary' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
                }`}
              >
                Summary
              </button>
              <button
                onClick={() => setActiveTab('actions')}
                className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                  activeTab === 'actions' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
                }`}
              >
                Actions ({activeNote?.actionItems?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('synthesis')}
                className={`flex-1 pb-2 text-center font-medium transition cursor-pointer ${
                  activeTab === 'synthesis' ? 'text-white border-b-2 border-[#8C45FF]' : 'text-white/40 hover:text-white'
                }`}
              >
                Synthesis
              </button>
            </div>

            {/* Insights Content Container */}
            <div className="flex-1 overflow-y-auto max-h-[360px] text-xs text-white/80 leading-relaxed font-exchange">
              {isProcessing && streamingDelta ? (
                <div className="whitespace-pre-wrap text-white">
                  {streamingDelta}
                  <span className="inline-block w-1.5 h-3.5 bg-[#8C45FF] ml-1 animate-pulse" />
                </div>
              ) : isProcessing ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 py-16 text-white/50">
                  <div className="w-6 h-6 border-2 border-[#8C45FF] border-t-transparent rounded-full animate-spin" />
                  <span className="text-[11px] font-mono">Streaming AI Intelligence...</span>
                </div>
              ) : activeTab === 'summary' ? (
                activeNote?.summary ? (
                  <div className="whitespace-pre-wrap text-white/90">
                    {activeNote.summary}
                  </div>
                ) : (
                  <div className="text-white/40 text-center py-16 text-xs">
                    Click 'Summarize' above to distill this note on-device.
                  </div>
                )
              ) : activeTab === 'actions' ? (
                activeNote?.actionItems && activeNote.actionItems.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {activeNote.actionItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleToggleActionItem(item.id)}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 transition cursor-pointer ${
                          item.completed 
                            ? 'bg-white/[0.02] border-white/5 text-white/30 line-through' 
                            : 'bg-white/[0.04] border-white/10 hover:border-white/20 text-white'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => {}}
                          className="mt-0.5 w-4 h-4 rounded bg-black/60 border-white/20 text-[#8C45FF] cursor-pointer"
                        />
                        <div className="flex-1 leading-snug">
                          <span>{item.text}</span>
                          <span className={`ml-2 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase ${
                            item.priority === 'HIGH' ? 'bg-rose-500/20 text-rose-300' :
                            item.priority === 'MED' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-blue-500/20 text-blue-300'
                          }`}>
                            {item.priority}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-white/40 text-center py-16 text-xs">
                    Click 'Actions' above to extract interactive to-dos.
                  </div>
                )
              ) : activeTab === 'synthesis' ? (
                multiSynthesisOutput ? (
                  <div className="whitespace-pre-wrap text-white/90">
                    {multiSynthesisOutput}
                  </div>
                ) : activeNote?.deepSynthesis ? (
                  <div className="whitespace-pre-wrap text-white/90">
                    {activeNote.deepSynthesis}
                  </div>
                ) : (
                  <div className="text-white/40 text-center py-16 text-xs">
                    Click 'Synthesis' or select 2+ notes on the left for cross-source reasoning.
                  </div>
                )
              ) : null}
            </div>

            {/* Copy / Export Result */}
            {(activeNote?.summary || activeNote?.deepSynthesis) && (
              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  onClick={() => copyText(activeTab === 'synthesis' ? (activeNote.deepSynthesis || '') : (activeNote.summary || ''))}
                  className="framer-btn-secondary px-3 py-1 rounded-lg text-xs text-white/70 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy Result'}</span>
                </button>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
