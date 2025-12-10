import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Agent, Message } from "../types";
import { memoryService } from "./memoryService";
import { telemetryService } from "./telemetryService";
import { sotService } from "./sotService";
import { compressionService } from "./compressionService";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey });
};

interface AgentResponse {
  text: string;
  sources?: { title: string; uri: string }[];
}

// --- TOOL DEFINITIONS ---
const WIKIPEDIA_TOOL_DEF = {
  type: "function",
  function: {
    name: "search_wikipedia",
    description: "Search Wikipedia for information about a topic.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search query topic" }
      },
      required: ["query"]
    }
  }
};

const searchWikipedia = async (query: string): Promise<string> => {
  try {
    const searchRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${query}&format=json&origin=*`);
    const searchData = await searchRes.json();
    if (!searchData.query?.search?.length) return "No articles found.";
    const title = searchData.query.search[0].title;
    const contentRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&titles=${title}&format=json&origin=*`);
    const contentData = await contentRes.json();
    const pageId = Object.keys(contentData.query?.pages || {})[0];
    return contentData.query.pages[pageId].extract || "No content.";
  } catch (error: any) {
    return `Error: ${error.message}`;
  }
};

export const determineNextSpeaker = async (
  history: Message[],
  agents: Agent[],
  useLocalLLM: boolean = false,
  localModelId: string = "mlabonne_gemma-3-27b-it-abliterated",
  baseUrl: string = "http://127.0.0.1:1234",
  sotData: string | null = null
): Promise<string | null> => {
  const availableAgents = agents.map(a => `${a.name} (ID: ${a.id}, Role: ${a.role}, Rank: ${a.rankTitle || 'Novice'})`).join('\n');
  
  const context = history.slice(-15).map(msg => {
      if (msg.agentId) {
        const msgAgent = agents.find(a => a.id === msg.agentId);
        return `${msgAgent ? msgAgent.name : 'Agent'}: ${msg.content}`;
      }
      return `User: ${msg.content}`;
  }).join('\n');

  // Optimization: Compress SoT data for routing decisions since detailed code isn't needed for routing
  let sotContext = "";
  if (sotData) {
     // Aggressive compression for routing
     const compressedSoT = await compressionService.compressPrompt(sotData, 0.05);
     sotContext = `\n\n[IDE CONTEXT SUMMARY]:\n${compressedSoT}\n`;
  }

  const prompt = `
    Orchestrate the swarm.
    Conversational History:
    ${context}
    ${sotContext}

    Available Agents:
    ${availableAgents}

    Who speaks next? Return ONLY the ID.
  `;
  
  if (useLocalLLM) {
    try {
      const response = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: localModelId,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.1,
          max_tokens: 10
        })
      });
      if (!response.ok) return null;
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      return agents.find(a => text.includes(a.id))?.id || null;
    } catch (e) { return null; }
  }

  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { temperature: 0.1 }
    });
    const text = response.text?.trim() || "";
    return agents.find(a => text.includes(a.id))?.id || null;
  } catch (e) { return null; }
};

export const generateAgentResponse = async (
  agent: Agent,
  history: Message[],
  userMessage: string,
  allAgents: Agent[] = [],
  useLocalLLM: boolean = false,
  localModelId: string = "mlabonne_gemma-3-27b-it-abliterated",
  baseUrl: string = "http://127.0.0.1:1234",
  sotData: string | null = null,
  enableSoT: boolean = true, // NEW PARAM
  enableCompression: boolean = true // NEW PARAM
): Promise<AgentResponse> => {
  
  const historyIds = new Set(history.map(m => m.id));
  const retrievedMemoryBlock = await memoryService.retrieveRelevantMemories(userMessage, historyIds);
  
  // --- COMPRESSION LOGIC ---
  let sotContext = "";
  if (sotData) {
    if (enableCompression) {
        const rate = compressionService.autoSelectCompression(sotData.length);
        const compressed = await compressionService.compressPrompt(sotData, rate);
        sotContext = `\n\n[COMPRESSED SOURCE OF TRUTH]:\n${compressed}\n`;
    } else {
        sotContext = `\n\n[SOURCE OF TRUTH]:\n${sotData}\n`;
    }
  }

  const rank = agent.rankTitle || 'Novice';
  const prestigeContext = `[Rank: ${rank}]`;
  const augmentedSystemInstruction = `${agent.systemInstruction}\n${prestigeContext}\n${retrievedMemoryBlock}\n${sotContext}`;
  const shouldRunLocally = useLocalLLM || agent.model === 'local-model';

  // --- SKELETON OF THOUGHT (SoT) FLOW ---
  // Trigger SoT if enabled, and query is relatively complex
  const isComplexQuery = userMessage.length > 40 && (userMessage.toLowerCase().includes("plan") || userMessage.toLowerCase().includes("list") || userMessage.toLowerCase().includes("explain") || userMessage.toLowerCase().includes("code") || userMessage.toLowerCase().includes("steps"));
  
  if (enableSoT && isComplexQuery) {
    try {
        let skeletonText = "";
        const skeletonPrompt = `
           User Request: ${userMessage}
           Task: Create a concise, numbered skeleton outline (max 5 points) to answer this. 
           Constraints: Return ONLY the numbered list. No intro/outro.
           Format:
           1. First step
           2. Second step
        `;

        // 1. Generate Skeleton (Local or Cloud)
        if (shouldRunLocally) {
            console.log("[SoT] Generating skeleton via Local LLM...");
            const res = await fetch(`${baseUrl}/v1/chat/completions`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: localModelId,
                    messages: [{ role: "user", content: skeletonPrompt }],
                    temperature: 0.3,
                    max_tokens: 250
                })
            });
            if (res.ok) {
                const data = await res.json();
                skeletonText = data.choices?.[0]?.message?.content?.trim() || "";
            }
        } else {
            console.log("[SoT] Generating skeleton via Cloud...");
            const ai = getClient();
            const skeletonRes = await ai.models.generateContent({
                model: "gemini-2.5-flash", 
                contents: skeletonPrompt,
                config: { temperature: 0.3 }
            });
            skeletonText = skeletonRes.text || "";
        }
        
        const points = sotService.parseSkeleton(skeletonText);

        if (points.length > 1) {
            // 2. Expand in Parallel
            // If running locally, this puts load on the local server (queueing or parallel if supported)
            // If running cloud, we still default to local for expansion to save cost/hybrid, or fallback if needed.
            console.log(`[SoT] Expanding ${points.length} points via ${shouldRunLocally ? 'Local' : 'Hybrid'} execution...`);
            
            const expansions = await sotService.expandPointsParallel(
                points, 
                sotContext + retrievedMemoryBlock, 
                baseUrl, 
                localModelId // Always attempts to use local for expansion if available
            );
            
            const mergedContent = sotService.mergeExpansions(skeletonText, expansions, points);
            return { text: mergedContent + "\n\n*(Generated via Skeleton-of-Thought)*" };
        }
    } catch (e) {
        console.warn("SoT generation failed, falling back to standard generation", e);
    }
  }

  // --- STANDARD GENERATION (Hybrid) ---

  if (shouldRunLocally) {
    try {
        // Auto-detect model if needed
        let activeModelId = localModelId;

        const messages: any[] = history.map(msg => ({ 
            role: "user", // Simplified mapping
            content: msg.content 
        }));
        messages.unshift({ role: "system", content: augmentedSystemInstruction });
        messages.push({ role: "user", content: userMessage });

        const response = await fetch(`${baseUrl}/v1/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
            model: activeModelId,
            messages: messages,
            temperature: 0.7
            })
        });
        
        if (!response.ok) throw new Error("Local LLM Error");
        const data = await response.json();
        return { text: data.choices?.[0]?.message?.content || "" };

    } catch(e: any) {
        return { text: `Error: ${e.message}` };
    }
  }

  // Gemini Cloud Logic
  try {
    const ai = getClient();
    
    // Compress history if it's huge
    let contextStr = history.map(m => `${m.agentId || 'User'}: ${m.content}`).join('\n');
    if (enableCompression && contextStr.length > 10000) {
        contextStr = await compressionService.compressPrompt(contextStr, 0.3);
    }

    const prompt = `
      Context: ${contextStr}
      ${augmentedSystemInstruction}
      User: ${userMessage}
    `;

    const isModernizer = agent.name.toLowerCase().includes("modernizer");
    
    const response = await ai.models.generateContent({
      model: agent.model,
      contents: prompt,
      config: { 
          tools: isModernizer ? [{ googleSearch: {} }] : undefined 
      }
    });

    const text = response.text || "";
    const sources: {title: string, uri: string}[] = [];
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        response.candidates[0].groundingMetadata.groundingChunks.forEach((chunk: any) => {
            if (chunk.web?.uri) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
        });
    }

    return { text, sources: sources.length ? sources : undefined };

  } catch (error: any) {
    return { text: `Error: ${error.message}` };
  }
};