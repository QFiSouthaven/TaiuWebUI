import { Agent } from '../types';

export class SoTService {
  /**
   * Parse skeleton outline into individual points
   * Handles numbered lists (1., 2., 3.) and bullets (-, *, •)
   */
  parseSkeleton(skeletonText: string): string[] {
    // Regex matches lines starting with number+dot or bullet point
    // ^\s* -> start of line, optional whitespace
    // (?:\d+\.|-|\*|•) -> number/bullet
    // \s+ -> whitespace
    // (.*) -> capture content
    const regex = /^\s*(?:\d+\.|-|\*|•)\s+(.*)/gm;
    const matches: string[] = [];
    let match;
    
    while ((match = regex.exec(skeletonText)) !== null) {
      if (match[1] && match[1].trim().length > 5) { // Filter out empty or too short points
        matches.push(match[1].trim());
      }
    }
    
    return matches;
  }

  /**
   * Expand all points in parallel using local LLM
   */
  async expandPointsParallel(
    points: string[],
    context: string,
    lmStudioUrl: string,
    modelId: string
  ): Promise<string[]> {
    
    // Limit concurrency to prevent OOM on local machine if points are many
    // Batches of 2-3 concurrent requests (safer for local VRAM)
    const BATCH_SIZE = 3; 
    const results: string[] = new Array(points.length).fill("");
    
    console.log(`[SoT] Expanding ${points.length} points via ${modelId}...`);

    for (let i = 0; i < points.length; i += BATCH_SIZE) {
      const batch = points.slice(i, i + BATCH_SIZE);
      const batchPromises = batch.map((point, idx) => {
        const actualIndex = i + idx;
        return this.expandSinglePoint(point, context, lmStudioUrl, modelId)
          .then(res => { 
              results[actualIndex] = res; 
              console.log(`[SoT] Point ${actualIndex + 1} expanded.`);
          })
          .catch(err => {
             console.error(`SoT expansion failed for point ${actualIndex}`, err);
             results[actualIndex] = `[Error expanding point: ${point}]`;
          });
      });
      
      // Wait for batch to finish
      await Promise.all(batchPromises);
    }

    return results;
  }

  private async expandSinglePoint(point: string, context: string, baseUrl: string, modelId: string): Promise<string> {
    const prompt = `
    Context:
    ${context.substring(0, 1000)}... (truncated)

    Task: Write a concise, technical expansion for the following point. Do not repeat the point itself.
    Point: "${point}"
    `;

    try {
      const controller = new AbortController();
      // Increased timeout to 60s for Local LLMs which might be slower or queued
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      const response = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 500, // Keep expansions concise
          stream: false
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error("Local LLM Error");
      const data = await response.json();
      return data.choices?.[0]?.message?.content?.trim() || "";
    } catch (e) {
      console.warn("SoT Single Point Expansion Failed", e);
      return ""; // Fail silently/gracefully for the merge step
    }
  }

  /**
   * Merge expanded points into coherent output
   */
  mergeExpansions(skeleton: string, expansions: string[], points: string[]): string {
    let finalDoc = "**Draft (Skeleton-of-Thought):**\n\n";
    
    points.forEach((point, index) => {
        finalDoc += `### ${point}\n${expansions[index] || "(No content generated)"}\n\n`;
    });

    return finalDoc;
  }
}

export const sotService = new SoTService();