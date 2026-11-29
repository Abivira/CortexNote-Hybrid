/**
 * CortexNote Hybrid: 4 Core AI Actions
 * Provides high-level methods for summarization, action item extraction,
 * auto-tagging, and deep research synthesis.
 */

import { 
  executeHybridPrompt, 
  type PrivacyMode,
  type RoutingOverride, 
  type StreamCallbacks, 
  type ExecutionMetadata 
} from './hybridEngine';

export interface ActionOptions {
  privacyMode?: PrivacyMode;
  routingOverride?: PrivacyMode | RoutingOverride;
  cloudApproved?: boolean;
  callbacks?: StreamCallbacks;
}

/**
 * 1. Fast Bullet-point Note Summarizer
 * Prioritizes on-device Gemini Nano 4 for instant, zero-latency micro-summaries.
 */
export async function summarizeNote(
  text: string, 
  options?: ActionOptions
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const systemInstruction = 
    'You are CortexNote\'s instant summarizer. Distill the provided note into clear, ' +
    'concise bullet points capturing essential findings, decisions, and takeaways.';

  const prompt = `Please summarize the following note concisely:\n\n${text}`;

  return executeHybridPrompt({
    prompt,
    systemInstruction,
    taskType: 'summary',
    routingOverride: options?.privacyMode ?? options?.routingOverride,
    cloudApproved: options?.cloudApproved,
    callbacks: options?.callbacks,
  });
}

/**
 * 2. Action Items & Next Steps Extractor
 * Identifies concrete to-dos with priority tags ([HIGH], [MED], [LOW]) and owners.
 */
export async function extractActionItems(
  text: string, 
  options?: ActionOptions
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const systemInstruction = 
    'You are CortexNote\'s action item extractor. Analyze the note and extract concrete, ' +
    'actionable to-dos with priority indicators ([HIGH], [MED], [LOW]) and assigned owners or deadlines if mentioned.';

  const prompt = `Extract all action items and next steps from this note:\n\n${text}`;

  return executeHybridPrompt({
    prompt,
    systemInstruction,
    taskType: 'actions',
    routingOverride: options?.privacyMode ?? options?.routingOverride,
    cloudApproved: options?.cloudApproved,
    callbacks: options?.callbacks,
  });
}

/**
 * 3. Smart Category & Topic Tag Generator
 * Generates 3-5 concise, searchable hashtags for instant note categorization.
 */
export async function generateTags(
  text: string, 
  options?: ActionOptions
): Promise<{ text: string; tags: string[]; metadata: ExecutionMetadata }> {
  const systemInstruction = 
    'You are CortexNote\'s taxonomy generator. Return 3 to 5 relevant, concise classification ' +
    'hashtags representing the main topics of this note (e.g. #Research #Security #Product).';

  const prompt = `Generate 3 to 5 relevant taxonomy hashtags for this text:\n\n${text}`;

  const result = await executeHybridPrompt({
    prompt,
    systemInstruction,
    taskType: 'tags',
    routingOverride: options?.privacyMode ?? options?.routingOverride,
    cloudApproved: options?.cloudApproved,
    callbacks: options?.callbacks,
  });

  // Extract hashtags from the generated text
  const tagMatches = result.text.match(/#[a-zA-Z0-9_\-]+/g);
  const tags = tagMatches ? Array.from(new Set(tagMatches)) : ['#Note', '#General'];

  return {
    text: result.text,
    tags,
    metadata: result.metadata,
  };
}

/**
 * 4. Deep Multi-Perspective Synthesis
 * Designed for complex documents, cross-source research, and thorough reasoning.
 * Routes to Cloud Gemini when text is long (>1,000 chars) or when cloud is explicitly enabled.
 */
export async function deepSynthesize(
  notesOrLongText: string, 
  options?: ActionOptions
): Promise<{ text: string; metadata: ExecutionMetadata }> {
  const systemInstruction = 
    'You are CortexNote\'s Deep Synthesis Engine. Provide a structured, in-depth analytical synthesis ' +
    'of the text, organizing your response into: 1. Executive Summary, 2. Key Insights & Evidence, ' +
    '3. Strategic & Technical Implications, and 4. Open Questions.';

  const prompt = `Perform a comprehensive analytical synthesis on the following material:\n\n${notesOrLongText}`;

  return executeHybridPrompt({
    prompt,
    systemInstruction,
    taskType: 'synthesis',
    routingOverride: options?.privacyMode ?? options?.routingOverride,
    cloudApproved: options?.cloudApproved,
    callbacks: options?.callbacks,
  });
}
