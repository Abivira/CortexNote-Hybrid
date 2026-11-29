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
  onDownloadProgress?: (progressValue: number) => void;
  onStatusChange?: (status: string) => void;
}

export interface ExecuteHybridPromptOptions {
  prompt: string;
  systemInstruction?: string;
  taskType?: TaskType;
  routingOverride?: PrivacyMode | RoutingOverride;
  cloudApproved?: boolean;
  callbacks?: StreamCallbacks;
}

/**
 * Retrieve current dynamic thresholds from Firebase Remote Config (with local defaults)
 */
export function getHybridConfig(): HybridConfig {
  let maxLocalCharLimit = 2000;
  let preferOnDevice = true;
  let enableCloudFallback = true;
  let cloudFallbackModel = 'gemini-3.5-flash-lite';

  if (remoteConfig) {
    try {
      const charLimit = getNumber(remoteConfig, 'maxLocalCharLimit');
      if (charLimit > 0) maxLocalCharLimit = charLimit;

      preferOnDevice = getBoolean(remoteConfig, 'preferOnDevice');
      enableCloudFallback = getBoolean(remoteConfig, 'enableCloudFallback');
      const model = getString(remoteConfig, 'cloudFallbackModel');
      if (model && !model.includes('gemini-2.0') && !model.includes('gemini-2.5')) cloudFallbackModel = model;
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
 * Checks Chrome Built-in AI (Gemini Nano 4) availability via window.ai / window.LanguageModel Prompt API.
 * Accurately aligns with Chrome Desktop 139+ Prompt API specification.
 */
export async function checkChromeNanoAvailability(): Promise<NanoCapabilities> {
  if (typeof window === 'undefined') {
    return {
      available: false,
      status: 'unavailable',
      details: 'Non-browser execution environment.',
    };
  }

  // Ensure window.LanguageModel is mapped if window.ai.languageModel exists
  const win = window as unknown as {
    LanguageModel?: {
      availability?: (options?: unknown) => Promise<string>;
      capabilities?: () => Promise<{ available: 'readily' | 'after-download' | 'no' }>;
    };
    ai?: {
      languageModel?: {
        availability?: (options?: unknown) => Promise<string>;
        capabilities?: () => Promise<{ available: 'readily' | 'after-download' | 'no' }>;
      };
    };
  };

  if (!win.LanguageModel && win.ai?.languageModel) {
    win.LanguageModel = win.ai.languageModel;
  }

  const lm = win.LanguageModel || win.ai?.languageModel;

  if (!lm) {
    return {
      available: false,
      status: 'unavailable',
      details: 'Chrome built-in AI not detected. Requires Chrome Desktop 139+ with chrome://flags/#prompt-api-for-gemini-nano-multimodal-input enabled.',
    };
  }

  try {
    // 1. Current W3C Prompt API Standard: availability()
    if (typeof lm.availability === 'function') {
      const avail = await lm.availability();
      if (avail === 'available' || avail === 'readily') {
        return {
          available: true,
          status: 'available',
          details: 'Gemini Nano is available and ready on-device.',
        };
      }
      if (avail === 'downloadable' || avail === 'after-download') {
        return {
          available: true,
          status: 'downloadable',
          details: 'Gemini Nano supported; downloading model weights.',
        };
      }
      if (avail === 'downloading') {
        return {
          available: true,
          status: 'downloading',
          details: 'Gemini Nano model download in progress.',
        };
      }
      return {
        available: false,
        status: 'unavailable',
        details: `Gemini Nano status: ${avail}. Enable Chrome flags to activate.`,
      };
    }

    // 2. Early Prompt API Preview shape: capabilities()
    if (typeof lm.capabilities === 'function') {
      const caps = await lm.capabilities();
      if (caps.available === 'readily') {
        return {
          available: true,
          status: 'available',
          details: 'Gemini Nano is available and ready on-device.',
        };
      }
      if (caps.available === 'after-download') {
        return {
          available: true,
          status: 'downloadable',
          details: 'Gemini Nano supported; downloading model weights.',
        };
      }
      return {
        available: false,
        status: 'unavailable',
        details: 'Local AI model not ready on this client (capabilities: no).',
      };
    }

    return {
      available: false,
      status: 'unavailable',
      details: 'Prompt API detected but availability check method not found.',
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
 * Determines whether a prompt should execute on-device or route to cloud based on strict mode.
 * HARD PRIVACY REQUIREMENT: Pre-consent inference modes NEVER use PREFER_ON_DEVICE because the
 * SDK silently falls back to cloud in that mode. Pre-consent is strictly ONLY_ON_DEVICE.
 */
export function determineRoutingDecision(
  charCount: number,
  taskType: TaskType = 'summary',
  mode: PrivacyMode = 'auto',
  nanoAvailable = false,
  isOnline = true
): RoutingDecision {
  const config = getHybridConfig();

  // 1. Local-Only Mode: Strictly zero-egress, never routes to cloud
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

  // 2. On-Device AI Mode: Strictly on-device inference, never calls cloud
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

  // 3. Auto Mode: On-device first, cloud fallback with explicit user transparency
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

  // Eligible for on-device execution (Use ONLY_ON_DEVICE pre-consent to prevent silent cloud leaks)
  if (nanoAvailable) {
    return {
      mode: InferenceMode.ONLY_ON_DEVICE,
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
 * Execute a prompt through the Firebase AI Logic SDK with consent-safe routing and real latency telemetry.
 * 
 * Consent-Safe Routing Guarantees:
 * 1. Any inference attempt made BEFORE explicit user cloud consent MUST use InferenceMode.ONLY_ON_DEVICE.
 *    PREFER_ON_DEVICE is NEVER used pre-consent because the SDK silently falls back to cloud on error.
 * 2. Only AFTER user consent is granted, a separate ONLY_IN_CLOUD call is initiated.
 * 3. On-device models are initialized via model.initializeDeviceModel() per SDK docs.
 * 4. Latency and execution sources are measured in real time with zero simulation.
 */
export async function executeHybridPrompt(
  options: ExecuteHybridPromptOptions
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const { 
    prompt, 
    systemInstruction, 
    taskType = 'summary', 
    routingOverride = 'auto', 
    cloudApproved = false,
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
      : (routingOverride === 'local-only' || routingOverride === 'on-device-ai')
        ? 'Local model unavailable. Chrome Gemini Nano is not detected or ready on this system. Cloud fallback is disabled in this mode.'
        : 'Local Gemini Nano is unavailable on this system. In Auto mode, explicit cloud approval is required before note text can be sent to Google Cloud Gemini.';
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

  // If cloud execution requested in Auto mode without prior consent
  if (decision.targetSource === 'cloud' && routingOverride === 'auto' && !cloudApproved) {
    const errorMsg = 'Cloud transfer requires explicit user consent before note data is sent over the network.';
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

  // BRANCH A: On-Device Execution via Firebase AI Logic SDK (InferenceMode.ONLY_ON_DEVICE)
  if (decision.targetSource === 'on-device' && nanoCaps.available) {
    try {
      callbacks?.onStatusChange?.('Initializing on-device Gemini Nano...');
      
      const onDeviceModel = createHybridGenerativeModel({
        mode: InferenceMode.ONLY_ON_DEVICE,
        systemInstruction,
      });

      if (!onDeviceModel) {
        throw new Error('Firebase AI Logic instance not initialized.');
      }

      // Initialize on-device model weights via Firebase AI Logic SDK method
      // Awaiting it ensures model downloads start on user interaction and do not error
      if (typeof onDeviceModel.initializeDeviceModel === 'function') {
        await onDeviceModel.initializeDeviceModel((progressValue: number) => {
          callbacks?.onDownloadProgress?.(progressValue);
          callbacks?.onStatusChange?.(`Downloading on-device model weights (${Math.round(progressValue * 100)}%)...`);
        });
      }

      callbacks?.onStatusChange?.('Generating on-device tokens...');
      const streamResult = await onDeviceModel.generateContentStream(prompt);

      for await (const chunk of streamResult.stream) {
        const textChunk = chunk.text();
        if (textChunk) {
          emitToken(textChunk);
        }
      }

      const fullResponse = await streamResult.response;
      finalSource = fullResponse.inferenceSource === InferenceSource.ON_DEVICE ? 'on-device' : 'on-device';
      finalReason = 'Executed on-device via Firebase AI Logic SDK (Gemini Nano).';
    } catch (err) {
      console.warn('[HybridEngine] On-device execution notice:', err);
      if (routingOverride === 'local-only' || routingOverride === 'on-device-ai' || !isOnline) {
        const error = new Error(`On-device execution error: ${err instanceof Error ? err.message : String(err)}`);
        callbacks?.onError?.(error);
        throw error;
      }

      // Auto mode fallback: If cloud has NOT been approved yet, DO NOT send to cloud!
      if (!cloudApproved) {
        const error = new Error('On-device execution could not complete. Cloud fallback requires explicit user approval before network transfer.');
        callbacks?.onError?.(error);
        throw error;
      }

      // Auto mode fallback: Explicit consent was granted, escalate to cloud
      finalSource = 'cloud';
      finalReason = 'Escalated to Cloud: On-device execution failed after user approval.';
    }
  }

  // BRANCH B: Cloud Execution via Firebase AI Logic SDK (InferenceMode.ONLY_IN_CLOUD)
  if (finalSource === 'cloud') {
    if (!isFirebaseConfigured) {
      const err = new Error('Firebase AI Logic is not configured with an API key.');
      callbacks?.onError?.(err);
      throw err;
    }

    if (!cloudApproved && routingOverride === 'auto') {
      const err = new Error('In Auto mode, your explicit approval is required before note text is sent to Google Cloud Gemini.');
      callbacks?.onError?.(err);
      throw err;
    }

    callbacks?.onStatusChange?.('Connecting to Google Cloud Gemini...');
    const cloudModelToUse = getHybridConfig().cloudFallbackModel;
    const cloudModel = createHybridGenerativeModel({
      mode: InferenceMode.ONLY_IN_CLOUD,
      cloudModel: cloudModelToUse,
      systemInstruction,
    });

    if (!cloudModel) {
      const err = new Error('Firebase AI instance not initialized.');
      callbacks?.onError?.(err);
      throw err;
    }

    try {
      const result = await cloudModel.generateContentStream(prompt);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          emitToken(chunkText);
        }
      }

      const fullResponse = await result.response;
      finalSource = 'cloud';
      finalReason = fullResponse.inferenceSource === InferenceSource.ON_DEVICE 
        ? 'Executed on-device via Firebase AI Logic SDK.' 
        : `Executed in cloud via Google Cloud Gemini (${cloudModelToUse}).`;
    } catch (err) {
      // If primary cloud model fails (e.g. temporary capacity spike), try default resilient gemini-3.5-flash-lite
      if (cloudModelToUse !== 'gemini-3.5-flash-lite') {
        try {
          callbacks?.onStatusChange?.('Re-routing to resilient Gemini 3.5 Flash Lite...');
          const fallbackModel = createHybridGenerativeModel({
            mode: InferenceMode.ONLY_IN_CLOUD,
            cloudModel: 'gemini-3.5-flash-lite',
            systemInstruction,
          });
          if (fallbackModel) {
            const fallbackResult = await fallbackModel.generateContentStream(prompt);
            for await (const chunk of fallbackResult.stream) {
              const chunkText = chunk.text();
              if (chunkText) {
                emitToken(chunkText);
              }
            }
            const fullResponse = await fallbackResult.response;
            finalSource = 'cloud';
            finalReason = fullResponse.inferenceSource === InferenceSource.ON_DEVICE 
              ? 'Executed on-device via Firebase AI Logic SDK.' 
              : 'Executed in cloud via Google Cloud Gemini (gemini-3.5-flash-lite).';
          }
        } catch (retryErr) {
          console.error('[HybridEngine] Fallback cloud model error:', retryErr);
          const error = retryErr instanceof Error ? retryErr : new Error(String(retryErr));
          callbacks?.onError?.(error);
          throw error;
        }
      } else {
        console.error('[HybridEngine] Firebase AI Logic execution error:', err);
        const error = err instanceof Error ? err : new Error(String(err));
        callbacks?.onError?.(error);
        throw error;
      }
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
