
import { Message } from '../types';
import { addRecord, getAllRecords, getRecord } from '../utils/db';

// Simple list of English stop words to filter out noise
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'the', 'this', 'but', 'they', 'have', 'had', 'what', 'when',
  'where', 'who', 'which', 'why', 'how', 'can', 'could', 'did', 'do', 'does'
]);

const tokenize = (text: string): Set<string> => {
  return new Set(
    text.toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .split(/\s+/)
      .filter(word => word.length > 2 && !STOP_WORDS.has(word))
  );
};

// Jaccard Similarity Coefficient: Intersection over Union
const calculateSimilarity = (queryTokens: Set<string>, docTokens: Set<string>): number => {
  if (queryTokens.size === 0 || docTokens.size === 0) return 0;
  
  let intersection = 0;
  queryTokens.forEach(token => {
    if (docTokens.has(token)) intersection++;
  });

  const union = queryTokens.size + docTokens.size - intersection;
  return intersection / union;
};

export const memoryService = {
  saveMessage: async (msg: Message) => {
    try {
      await addRecord({
        id: msg.id,
        agentId: msg.agentId,
        content: msg.content,
        timestamp: msg.timestamp,
        qualityScore: 0 // Default neutral score
      });
    } catch (e) {
      console.error("Failed to save memory:", e);
    }
  },

  // Cause & Effect Logic: Boost the quality score of a memory
  reinforceMemory: async (id: string) => {
    try {
      const record = await getRecord(id);
      if (record) {
        // Increment quality score (Effect)
        record.qualityScore = (record.qualityScore || 0) + 1.0;
        await addRecord(record);
        console.log(`[Memory Learning] Reinforced memory ${id}. New Score: ${record.qualityScore}`);
      }
    } catch (e) {
      console.error("Failed to reinforce memory:", e);
    }
  },

  retrieveRelevantMemories: async (query: string, excludeIds: Set<string> = new Set(), limit: number = 5): Promise<string> => {
    try {
      const memories = await getAllRecords();
      if (memories.length === 0) return "";

      const queryTokens = tokenize(query);
      if (queryTokens.size === 0) return "";

      const scoredMemories = memories
        .filter(mem => !excludeIds.has(mem.id)) // Don't retrieve what's already in context
        .map(mem => {
          const docTokens = tokenize(mem.content);
          const baseScore = calculateSimilarity(queryTokens, docTokens);
          
          // --- LEARNING ALGORITHM WEIGHTS ---
          // 1. Recency Bias: Slightly prefer newer memories
          const recencyBoost = (mem.timestamp / Date.now()) * 0.05; 
          
          // 2. Quality Boost (RLHF): Heavily prefer "Liked" memories
          // If a memory was liked (qualityScore >= 1), it gets a massive boost (e.g. +25% relevance per like)
          const qualityBoost = (mem.qualityScore || 0) * 0.25;

          return {
            ...mem,
            score: baseScore + recencyBoost + qualityBoost
          };
        })
        .filter(mem => mem.score > 0.05) // Minimum relevance threshold
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      if (scoredMemories.length === 0) return "";

      // Format for the LLM with "Learned" indicators
      const formattedMemories = scoredMemories.map(m => {
        const dateStr = new Date(m.timestamp).toLocaleString();
        const role = m.agentId ? "Agent" : "User";
        const learnedTag = (m.qualityScore && m.qualityScore > 0) ? " [VERIFIED USEFUL]" : "";
        return `[${dateStr}] ${role}${learnedTag}: ${m.content}`;
      }).join('\n');

      return `\n\n[LONG-TERM MEMORY RECALL - The following past interactions may be relevant]:\n${formattedMemories}\n[END MEMORY RECALL]\n`;

    } catch (e) {
      console.error("Memory retrieval failed:", e);
      return "";
    }
  }
};
