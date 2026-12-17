import { SearchService, SearchResult, AgentTraceInfo } from './search.service';

const mockCreate = jest.fn();

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
  }));
});

const makeService = () => {
  const agentService = { decidePlainSearchStrategy: jest.fn() } as any;
  const embeddingsService = { generateEmbedding: jest.fn() } as any;
  const dataSource = { query: jest.fn() } as any;
  const service = new SearchService(agentService, embeddingsService, dataSource);
  return { service, agentService, embeddingsService, dataSource };
};

const chunks: SearchResult[] = [
  { id: 'c1', content: 'La política de vacaciones indica 15 días hábiles por año.', document_id: 'd1', distance: 0.1 },
];

describe('SearchService.synthesizeResponse', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, OPENAI_API_KEY: 'test-key' };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('returns clarification directly and does not mention fragments', async () => {
    const { service } = makeService();
    const trace: AgentTraceInfo = { decision: 'ask_clarification', reasoning: '¿Podrías indicar el período que te interesa?', query: 'ventas' };

    const answer = await service.synthesizeResponse('ventas', [], [], trace);

    expect(answer).toContain('período');
    expect(answer.toLowerCase()).not.toContain('fragmento');
    expect(answer.toLowerCase()).not.toContain('se encontraron');
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('returns a natural no-info message when there are no chunks', async () => {
    const { service } = makeService();

    const answer = await service.synthesizeResponse('¿Cuál es la política?', [], [], { decision: 'search', reasoning: 'ok', query: 'politica' });

    expect(answer.toLowerCase()).not.toContain('fragmento');
    expect(answer.toLowerCase()).not.toContain('se encontraron');
    expect(answer.length).toBeGreaterThan(20);
  });

  it('uses OpenAI answer when chunks exist', async () => {
    mockCreate.mockResolvedValue({ choices: [{ message: { content: 'Tienes 15 días hábiles de vacaciones por año.' } }] });
    const { service } = makeService();

    const answer = await service.synthesizeResponse('¿Cuántos días de vacaciones tengo?', chunks, [], { decision: 'search', reasoning: 'ok', query: 'vacaciones' });

    expect(answer).toBe('Tienes 15 días hábiles de vacaciones por año.');
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const payload = mockCreate.mock.calls[0][0];
    expect(payload.model).toBe('gpt-4o-mini');
  });

  it('returns a polite error when OpenAI is not configured (no chunk dump)', async () => {
    delete process.env.OPENAI_API_KEY;
    const { service } = makeService();

    const answer = await service.synthesizeResponse('pregunta', chunks, [], { decision: 'search', reasoning: 'ok', query: 'pregunta' });

    expect(answer.toLowerCase()).not.toContain('fragmento');
    expect(answer.toLowerCase()).not.toContain('se encontraron');
    expect(answer).not.toContain(chunks[0].content);
  });
});
