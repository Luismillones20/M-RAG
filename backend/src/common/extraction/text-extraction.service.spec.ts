import { TextExtractionService } from './text-extraction.service';

const mockGetFileStream = jest.fn();
const mockPdfParseGetText = jest.fn();
const mockPdfParseDestroy = jest.fn();

jest.mock('../storage/storage.service', () => ({
  StorageService: jest.fn().mockImplementation(() => ({
    getFileStream: mockGetFileStream,
  })),
}));

jest.mock('pdf-parse', () => ({
  PDFParse: jest.fn().mockImplementation(() => ({
    getText: mockPdfParseGetText,
    destroy: mockPdfParseDestroy,
  })),
}));

describe('TextExtractionService', () => {
  let service: TextExtractionService;
  const { PDFParse } = jest.requireMock('pdf-parse');
  const { StorageService } = jest.requireMock('../storage/storage.service');

  beforeEach(() => {
    jest.clearAllMocks();
    mockPdfParseDestroy.mockResolvedValue(undefined);
    mockGetFileStream.mockResolvedValue([Buffer.from('%PDF-1.4 fake')]);
    service = new TextExtractionService(new StorageService());
  });

  it('extracts text using pdf-parse v2 API', async () => {
    mockPdfParseGetText.mockResolvedValue({ text: '  Hola mundo desde PDF  ' });

    const result = await service.extractTextFromPdf('s3://docs-bucket/company/file.pdf');

    expect(PDFParse).toHaveBeenCalledWith({ data: expect.any(Buffer) });
    expect(mockPdfParseGetText).toHaveBeenCalledTimes(1);
    expect(result).toBe('Hola mundo desde PDF');
  });

  it('throws a clear error when parser fails and fallback output is binary garbage', async () => {
    mockPdfParseGetText.mockRejectedValue(new Error('parse failed'));
    // Force fallback to see raw PDF internals (compressed/binary-like content)
    mockGetFileStream.mockResolvedValue([
      Buffer.from('%PDF-1.4\nBT (endstream endobj /Filter /FlateDecode x\u0001\u0002\u0003) ET', 'latin1'),
    ]);

    await expect(service.extractTextFromPdf('s3://docs-bucket/company/broken.pdf')).rejects.toThrow(
      /PDF sin texto legible/,
    );
  });

  it('returns fallback text only when it looks like readable content', async () => {
    mockPdfParseGetText.mockRejectedValue(new Error('parse failed'));
    mockGetFileStream.mockResolvedValue([Buffer.from('%PDF-1.4\nBT (Hola este es un texto legible) ET', 'latin1')]);

    const result = await service.extractTextFromPdf('s3://docs-bucket/company/readable.pdf');

    expect(result).toContain('Hola este es un texto legible');
  });

  it('throws a clear error when the file is not a valid PDF', async () => {
    mockGetFileStream.mockResolvedValue([Buffer.from('NOT A PDF FILE')]);

    await expect(service.extractTextFromPdf('s3://docs-bucket/company/file.pdf')).rejects.toThrow(
      /Archivo PDF no válido/,
    );
  });
});
