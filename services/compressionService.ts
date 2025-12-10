export class CompressionService {
  private proxyUrl: string;

  constructor(proxyUrl: string = 'http://localhost:1234') {
    this.proxyUrl = proxyUrl;
  }

  /**
   * Compress text using the Node.js Proxy -> Python LLMLingua
   * @param text - Original prompt text
   * @param rate - Compression rate (0.1 = 10x compression, 1.0 = no compression)
   */
  async compressPrompt(text: string, rate: number): Promise<string> {
    try {
      const response = await fetch(`${this.proxyUrl}/compress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, rate })
      });

      if (!response.ok) {
        console.warn('Compression service responded with error', response.status);
        return text; // Fallback to original
      }

      const data = await response.json();
      if (data.error) {
        console.warn('Compression engine error:', data.error);
        return text;
      }

      console.log(`[LLMLingua] Compressed ${data.origin_tokens} -> ${data.compressed_tokens} tokens (Ratio: ${data.ratio})`);
      return data.compressed_text;

    } catch (e) {
      console.error('Failed to connect to compression service:', e);
      return text; // Fail safe
    }
  }

  /**
   * Auto-select optimal compression rate based on character count estimate
   * (Roughly 4 chars = 1 token)
   */
  autoSelectCompression(textLength: number): number {
    const estimatedTokens = textLength / 4;
    
    if (estimatedTokens < 2000) return 1.0; // Don't compress small contexts
    if (estimatedTokens < 10000) return 0.5; // 2x compression
    if (estimatedTokens < 30000) return 0.2; // 5x compression
    return 0.1; // 10x aggressive compression for massive dumps
  }
}

export const compressionService = new CompressionService();