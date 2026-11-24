/**
 * Hybrid AI Inference Capability Detection and Types
 * Used in Phase 1 diagnostics and Phase 2 prompt execution.
 */

export interface NanoCapabilities {
  available: boolean;
  status: 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'checking';
  details: string;
}

export interface HybridStatus {
  appInitialized: boolean;
  appCheckActive: boolean;
  aiLogicReady: boolean;
  firestoreReady: boolean;
  authReady: boolean;
  remoteConfigReady: boolean;
  nanoCapabilities: NanoCapabilities;
}

/**
 * Checks Chrome Built-in AI (Gemini Nano) availability
 */
export async function checkChromeNanoAvailability(): Promise<NanoCapabilities> {
  if (typeof window === 'undefined') {
    return {
      available: false,
      status: 'unavailable',
      details: 'Non-browser environment',
    };
  }

  try {
    // Window AI Prompt API (Chrome 128+)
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
        details: 'Chrome Built-in AI flag not enabled or unsupported browser. Cloud fallback will be used.',
      };
    }

    if (typeof aiScope.languageModel.capabilities === 'function') {
      const caps = await aiScope.languageModel.capabilities();
      if (caps.available === 'readily') {
        return {
          available: true,
          status: 'available',
          details: 'Gemini Nano is downloaded and ready for zero-latency local inference.',
        };
      } else if (caps.available === 'after-download') {
        return {
          available: true,
          status: 'downloadable',
          details: 'Gemini Nano is supported but model download will be initiated on first prompt.',
        };
      }
    }

    return {
      available: false,
      status: 'unavailable',
      details: 'Local AI model not ready. Firebase AI Logic will automatically route to Cloud Gemini.',
    };
  } catch (error) {
    return {
      available: false,
      status: 'unavailable',
      details: `Detection error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
