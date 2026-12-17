import { ChunkingService } from './chunking.service';

describe('ChunkingService', () => {
  let service: ChunkingService;

  beforeEach(() => {
    service = new ChunkingService();
  });

  it('returns empty array for empty input', () => {
    expect(service.chunkText('')).toEqual([]);
  });

  it('packs paragraphs into chunks and preserves content', () => {
    const text = 'Primer párrafo.\n\nSegundo párrafo.\n\nTercer párrafo.';
    const chunks = service.chunkText(text, 1);

    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toContain('Primer párrafo.');
    expect(chunks[0].content).toContain('Segundo párrafo.');
    expect(chunks[0].pageNumber).toBe(1);
    expect(chunks[0].chunkNumber).toBe(0);
  });

  it('splits oversized paragraphs into bounded chunks', () => {
    const longText = 'A'.repeat(2600);
    const chunks = service.chunkText(longText);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(1200);
      expect(chunk.content.length).toBeGreaterThan(0);
    }
  });
});
