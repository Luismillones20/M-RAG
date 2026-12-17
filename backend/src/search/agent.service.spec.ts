import { AgentService } from './agent.service';

const mockCreate = jest.fn();

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
  }));
});

describe('AgentService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, OPENAI_API_KEY: 'test-key' };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('falls back to direct search when OPENAI_API_KEY is missing', async () => {
    delete process.env.OPENAI_API_KEY;
    const service = new AgentService();
    const executeSearch = jest.fn().mockResolvedValue([{ id: '1' }]);

    const result = await service.decidePlainSearchStrategy('hola', [], executeSearch);

    expect(result.decision).toBe('search');
    expect(result.results).toEqual([{ id: '1' }]);
    expect(executeSearch).toHaveBeenCalledWith('hola');
  });

  it('returns ask_clarification when the model asks for clarification', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            tool_calls: [
              {
                id: 'call-1',
                type: 'function',
                function: {
                  name: 'ask_clarification',
                  arguments: JSON.stringify({ question: '¿A qué período te refieres?' }),
                },
              },
            ],
          },
        },
      ],
    });

    const service = new AgentService();
    const executeSearch = jest.fn().mockResolvedValue([]);
    const result = await service.decidePlainSearchStrategy('ventas', [], executeSearch);

    expect(result.decision).toBe('ask_clarification');
    expect(result.trace.reasoning).toContain('período');
    expect(result.results).toEqual([]);
    expect(executeSearch).not.toHaveBeenCalled();
  });

  it('executes search for a direct search decision', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            tool_calls: [
              {
                id: 'call-2',
                type: 'function',
                function: {
                  name: 'search',
                  arguments: JSON.stringify({ query: 'politica de vacaciones', reasoning: 'La consulta es clara.' }),
                },
              },
            ],
          },
        },
      ],
    });

    const service = new AgentService();
    const executeSearch = jest.fn().mockResolvedValue([{ id: 'doc-1' }]);
    const result = await service.decidePlainSearchStrategy('vacaciones', [], executeSearch);

    expect(result.decision).toBe('search');
    expect(result.trace.query).toBe('politica de vacaciones');
    expect(executeSearch).toHaveBeenCalledWith('politica de vacaciones');
    expect(result.results).toEqual([{ id: 'doc-1' }]);
  });
});
