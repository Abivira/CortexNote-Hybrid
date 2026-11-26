/**
 * Hybrid AI Inference Engine for CortexNote
 * Implements dynamic on-device vs. cloud routing via Firebase AI Logic & Remote Config.
 */

import { 
  createHybridGenerativeModel, 
  remoteConfig, 
  getNumber, 
  getBoolean, 
  getString, 
  isFirebaseConfigured,
  InferenceMode, 
  InferenceSource 
} from '../../lib/firebase';

export type PrivacyMode = 'local-only' | 'on-device-ai' | 'auto';
export type RoutingOverride = PrivacyMode;
export type TaskType = 'summary' | 'actions' | 'tags' | 'synthesis' | 'custom';

export interface NanoCapabilities {
  available: boolean;
  status: 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'checking';
  details: string;
}

export interface HybridConfig {
  maxLocalCharLimit: number;
  preferOnDevice: boolean;
  enableCloudFallback: boolean;
  cloudFallbackModel: string;
}

export interface ExecutionMetadata {
  executionSource: 'on-device' | 'cloud';
  timeToFirstTokenMs: number;
  totalLatencyMs: number;
  reason: string;
  charCount: number;
  tokensStreamed: number;
}

export interface StreamCallbacks {
  onToken: (token: string, fullText: string) => void;
  onMetadata?: (meta: ExecutionMetadata) => void;
  onError?: (error: Error) => void;
}

export interface ExecuteHybridPromptOptions {
  prompt: string;
  systemInstruction?: string;
  taskType?: TaskType;
  routingOverride?: PrivacyMode | RoutingOverride;
  callbacks?: StreamCallbacks;
}

/**
 * Retrieve current dynamic thresholds from Firebase Remote Config (with local defaults)
 */
export function getHybridConfig(): HybridConfig {
  let maxLocalCharLimit = 2000;
  let preferOnDevice = true;
  let enableCloudFallback = true;
  let cloudFallbackModel = 'gemini-2.0-flash';

  if (remoteConfig) {
    try {
      const charLimit = getNumber(remoteConfig, 'maxLocalCharLimit');
      if (charLimit > 0) maxLocalCharLimit = charLimit;

      preferOnDevice = getBoolean(remoteConfig, 'preferOnDevice');
      enableCloudFallback = getBoolean(remoteConfig, 'enableCloudFallback');
      const model = getString(remoteConfig, 'cloudFallbackModel');
      if (model) cloudFallbackModel = model;
    } catch {
      // Fallback to defaults
    }
  }

  return {
    maxLocalCharLimit,
    preferOnDevice,
    enableCloudFallback,
    cloudFallbackModel,
  };
}

/**
 * Checks Chrome Built-in AI (Gemini Nano 4) availability via window.ai Prompt API
 */
export async function checkChromeNanoAvailability(): Promise<NanoCapabilities> {
  if (typeof window === 'undefined') {
    return {
      available: false,
      status: 'unavailable',
      details: 'Non-browser execution environment.',
    };
  }

  try {
    const aiScope = (window as unknown as { 
      ai?: { 
        languageModel?: { 
          capabilities?: () => Promise<{ available: 'readily' | 'after-download' | 'no' }> 
        } 
      } 
    }).ai;

    if (!aiScope || !aiScope.languageModel) {
      return {
        available: false,
        status: 'unavailable',
        details: 'Chrome built-in AI not active. Requires Chrome with Prompt API enabled.',
      };
    }

    if (typeof aiScope.languageModel.capabilities === 'function') {
      const caps = await aiScope.languageModel.capabilities();
      if (caps.available === 'readily') {
        return {
          available: true,
          status: 'available',
          details: 'Gemini Nano is available and ready on-device.',
        };
      } else if (caps.available === 'after-download') {
        return {
          available: true,
          status: 'downloadable',
          details: 'Gemini Nano supported; downloading model weights.',
        };
      }
    }

    return {
      available: false,
      status: 'unavailable',
      details: 'Local AI model not ready on this client.',
    };
  } catch (error) {
    return {
      available: false,
      status: 'unavailable',
      details: `Detection error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export interface RoutingDecision {
  mode: InferenceMode;
  targetSource: 'on-device' | 'cloud';
  reason: string;
}

/**
 * Determines whether a prompt should execute on-device or route to cloud based on strict mode
 */
export function determineRoutingDecision(
  charCount: number,
  taskType: TaskType = 'summary',
  mode: PrivacyMode = 'auto',
  nanoAvailable = false,
  isOnline = true
): RoutingDecision {
  const config = getHybridConfig();

  // 1. Local-Only Mode: True zero-egress, never routes to cloud
  if (mode === 'local-only') {
    if (nanoAvailable) {
      return {
        mode: InferenceMode.ONLY_ON_DEVICE,
        targetSource: 'on-device',
        reason: 'Local-only Mode: Executing on-device via Gemini Nano. Cloud sync and cloud AI are disabled.',
      };
    }
    return {
      mode: InferenceMode.ONLY_ON_DEVICE,
      targetSource: 'on-device',
      reason: 'Local-only Mode: Local model unavailable. Cloud fallback is blocked.',
    };
  }

  // 2. On-Device AI Mode: Never calls cloud inference
  if (mode === 'on-device-ai') {
    if (nanoAvailable) {
      return {
        mode: InferenceMode.ONLY_ON_DEVICE,
        targetSource: 'on-device',
        reason: 'On-device AI Mode: Executing on-device via Gemini Nano (Cloud inference disabled).',
      };
    }
    return {
      mode: InferenceMode.ONLY_ON_DEVICE,
      targetSource: 'on-device',
      reason: 'On-device AI Mode: Local Gemini Nano is unavailable on this system. Cloud fallback is disabled.',
    };
  }

  // 3. Auto Mode: On-device first, cloud fallback with transparency
  if (!isOnline) {
    if (nanoAvailable) {
      return {
        mode: InferenceMode.ONLY_ON_DEVICE,
        targetSource: 'on-device',
        reason: 'Offline: Executing on-device via Gemini Nano (Zero network).',
      };
    }
    return {
      mode: InferenceMode.ONLY_ON_DEVICE,
      targetSource: 'on-device',
      reason: 'Offline: Network is disconnected and local Gemini Nano is not detected.',
    };
  }

  // Synthesis tasks favor cloud reasoning if context is high
  if (taskType === 'synthesis' && charCount > 1000) {
    return {
      mode: InferenceMode.ONLY_IN_CLOUD,
      targetSource: 'cloud',
      reason: `Cloud Routing: Task is multi-document deep synthesis (${charCount.toLocaleString()} chars).`,
    };
  }

  // Input exceeds character threshold
  if (charCount > config.maxLocalCharLimit) {
    return {
      mode: InferenceMode.ONLY_IN_CLOUD,
      targetSource: 'cloud',
      reason: `Cloud Fallback: Input length (${charCount.toLocaleString()} chars) exceeds local limit of ${config.maxLocalCharLimit.toLocaleString()} chars.`,
    };
  }

  // Eligible for on-device execution
  if (nanoAvailable) {
    return {
      mode: InferenceMode.PREFER_ON_DEVICE,
      targetSource: 'on-device',
      reason: `On-Device: Note within local limit (${charCount.toLocaleString()} / ${config.maxLocalCharLimit.toLocaleString()} chars). Executing locally on Gemini Nano.`,
    };
  }

  // Local model unavailable in Auto mode -> routes to cloud
  return {
    mode: InferenceMode.ONLY_IN_CLOUD,
    targetSource: 'cloud',
    reason: 'Cloud Fallback: Local model unavailable on this browser. Routing to Cloud Gemini.',
  };
}

/**
 * Execute a prompt through the hybrid inference engine with real latency measurement and zero simulation
 */
export async function executeHybridPrompt(
  options: ExecuteHybridPromptOptions
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const { 
    prompt, 
    systemInstruction, 
    taskType = 'summary', 
    routingOverride = 'auto', 
    callbacks 
  } = options;

  const startTime = performance.now();
  let firstTokenTime: number | null = null;
  let aggregatedText = '';
  let tokensStreamed = 0;

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const nanoCaps = await checkChromeNanoAvailability();
  const decision = determineRoutingDecision(
    prompt.length,
    taskType,
    routingOverride,
    nanoCaps.available,
    isOnline
  );

  // If local execution requested but local model is missing
  if (decision.targetSource === 'on-device' && !nanoCaps.available) {
    const errorMsg = !isOnline 
      ? 'Device is offline and local Gemini Nano is not detected on this browser.'
      : 'Local model unavailable. Chrome Gemini Nano is not detected or ready on this system. Cloud fallback is disabled in this mode.';
    const error = new Error(errorMsg);
    callbacks?.onError?.(error);
    throw error;
  }

  // If cloud execution requested but forbidden by current mode
  if (decision.targetSource === 'cloud' && (routingOverride === 'local-only' || routingOverride === 'on-device-ai')) {
    const errorMsg = `Cloud execution is blocked in ${routingOverride === 'local-only' ? 'Local-only' : 'On-device AI'} mode.`;
    const error = new Error(errorMsg);
    callbacks?.onError?.(error);
    throw error;
  }

  const emitToken = (token: string) => {
    if (firstTokenTime === null) {
      firstTokenTime = performance.now();
    }
    aggregatedText += token;
    tokensStreamed++;
    callbacks?.onToken?.(token, aggregatedText);
  };

  let finalSource: 'on-device' | 'cloud' = decision.targetSource;
  let finalReason = decision.reason;

  // Branch A: Real On-Device Execution via Chrome Prompt API
  const windowAI = (typeof window !== 'undefined' 
    ? (window as unknown as { ai?: { languageModel?: { create: (opts: unknown) => Promise<{ promptStreaming: (p: string) => AsyncIterable<string>; destroy?: () => void }> } } }).ai 
    : null);
  
  if (decision.targetSource === 'on-device' && nanoCaps.available && windowAI?.languageModel?.create) {
    try {
      const session = await windowAI.languageModel.create({
        systemPrompt: systemInstruction || 'You are CortexNote Hybrid AI assistant.',
      });

      const stream = session.promptStreaming(prompt);
      let previousChunk = '';

      for await (const chunk of stream) {
        const newDelta = chunk.slice(previousChunk.length);
        previousChunk = chunk;
        if (newDelta) {
          emitToken(newDelta);
        }
      }

      if (typeof session.destroy === 'function') {
        session.destroy();
      }

      finalSource = 'on-device';
      finalReason = 'Executed on-device via Chrome Gemini Nano.';
    } catch (err) {
      console.warn('[HybridEngine] On-device execution failed:', err);
      if (routingOverride === 'local-only' || routingOverride === 'on-device-ai' || !isOnline) {
        throw new Error(`On-device execution error: ${err instanceof Error ? err.message : String(err)}`);
      }
      // If in Auto mode and online, escalate to cloud
      finalSource = 'cloud';
      finalReason = 'Fallback to Cloud: On-device execution failed.';
    }
  }

  // Branch B: Real Cloud Execution via Firebase AI Logic SDK
  if (finalSource === 'cloud') {
    if (!isFirebaseConfigured) {
      const err = new Error('Firebase AI Logic is not configured with an API key.');
      callbacks?.onError?.(err);
      throw err;
    }

    const model = createHybridGenerativeModel({
      mode: decision.mode,
      cloudModel: getHybridConfig().cloudFallbackModel,
      systemInstruction,
    });

    if (!model) {
      const err = new Error('Firebase AI instance not initialized.');
      callbacks?.onError?.(err);
      throw err;
    }

    try {
      const result = await model.generateContentStream(prompt);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          emitToken(chunkText);
        }
      }

      const fullResponse = await result.response;
      if (fullResponse.inferenceSource === InferenceSource.ON_DEVICE) {
        finalSource = 'on-device';
        finalReason = 'Executed on-device via Firebase AI Logic.';
      } else {
        finalSource = 'cloud';
        finalReason = 'Executed in cloud via Google Cloud Gemini.';
      }
    } catch (err) {
      console.error('[HybridEngine] Firebase AI Logic real execution error:', err);
      const error = err instanceof Error ? err : new Error(String(err));
      callbacks?.onError?.(error);
      throw error;
    }
  }

  const endTime = performance.now();
  const totalLatencyMs = Math.round(endTime - startTime);
  const timeToFirstTokenMs = Math.round((firstTokenTime ?? endTime) - startTime);

  const metadata: ExecutionMetadata = {
    executionSource: finalSource,
    timeToFirstTokenMs,
    totalLatencyMs,
    reason: finalReason,
    charCount: prompt.length,
    tokensStreamed,
  };

  callbacks?.onMetadata?.(metadata);

  return {
    text: aggregatedText,
    metadata,
  };
}
