import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as path from 'path';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class TextExtractionService {
  private logger = new Logger(TextExtractionService.name);

  constructor(private storageService: StorageService) {
    try {
      require.resolve('pdf-parse');
    } catch {
      this.logger.warn('pdf-parse not available; PDF extraction will fail with a clear error');
    }
  }

  private async readFileFromMinio(filePath: string): Promise<{ buffer: Buffer; fileName: string }> {
    // Parse S3 path: s3://bucket-name/object-key
    let bucket: string;
    let objectKey: string;
    let fileName: string;
    try {
      const s3Url = new URL(filePath);
      bucket = s3Url.hostname;
      objectKey = s3Url.pathname.substring(1);
      fileName = path.basename(objectKey);
    } catch {
      throw new BadRequestException(
        'Ruta de archivo no válida.',
      );
    }

    this.logger.log(`[EXTRACT] Reading file from MinIO - Bucket: ${bucket}, Object: ${objectKey}`);

    let fileStream: any;
    try {
      fileStream = await this.storageService.getFileStream(bucket, objectKey);
    } catch (error: any) {
      const detail = error?.message || String(error);
      throw new BadRequestException(
        'No se pudo leer el archivo.',
      );
    }

    const chunks: Buffer[] = [];
    for await (const chunk of fileStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);
    this.logger.log(`[EXTRACT] ✅ Retrieved ${buffer.length} bytes from MinIO`);

    if (!buffer.length) {
      throw new BadRequestException('Archivo vacío o ilegible.');
    }

    return { buffer, fileName };
  }

  async extractTextFromPdf(filePath: string): Promise<string> {
    const { buffer, fileName } = await this.readFileFromMinio(filePath);

    const ext = path.extname(fileName).toLowerCase();
    if (ext && ext !== '.pdf') {
      throw new BadRequestException(
        'Solo se permiten archivos PDF.',
      );
    }

    // Basic signature check to give a clear message for wrong/corrupt files.
    const header = buffer.subarray(0, 8).toString('latin1');
    if (!header.startsWith('%PDF-')) {
      throw new BadRequestException(
        'Archivo PDF no válido.',
      );
    }

    this.logger.log(`[EXTRACT] Parsing PDF locally: ${fileName}`);

    let parseErrorDetail = '';
    try {
      // pdf-parse v2 exports a PDFParse class (not a callable function).
      const { PDFParse } = require('pdf-parse');
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      await parser.destroy().catch(() => undefined);
      const text = result?.text?.trim() || '';
      if (this.looksLikeReadableText(text)) {
        this.logger.log(`[EXTRACT] ✅ Extracted ${text.length} characters from ${fileName}`);
        return text;
      }
      if (text.length > 0) {
        parseErrorDetail = 'el contenido extraído no parece texto legible';
      }
    } catch (err: any) {
      parseErrorDetail = err?.message || String(err);
      this.logger.warn(`[EXTRACT] pdf-parse failed: ${parseErrorDetail}, attempting fallback text stream extraction`);
      const fallback = this.extractTextStreamsSync(buffer);
      if (this.looksLikeReadableText(fallback)) {
        this.logger.log(`[EXTRACT] ✅ Extracted ${fallback.length} characters from ${fileName} (fallback)`);
        return fallback;
      }
    }

    // Nothing readable found: give an actionable reason.
    const looksScanned = this.looksLikeScannedPdf(buffer);
    if (looksScanned) {
      throw new BadRequestException(
        'PDF sin texto legible.',
      );
    }

    throw new BadRequestException(
      'PDF sin texto legible.',
    );
  }

  private looksLikeReadableText(text: string): boolean {
    const sample = text.trim().slice(0, 2000);
    if (sample.length < 20) return false;
    // Reject obvious PDF structure/binary markers.
    if (/endobj|endstream|FlateDecode|\/Type\s*\/|stream\s*x/.test(sample)) return false;
    // Require a reasonable ratio of letters/numbers/common punctuation.
    const readable = sample.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s.,;:()\-_'"\n]/g)?.length ?? 0;
    return readable / sample.length > 0.85;
  }

  private looksLikeScannedPdf(buffer: Buffer): boolean {
    // Heuristic: image XObjects present but very few/no text drawing operators.
    const sample = buffer.toString('latin1', 0, Math.min(buffer.length, 200000));
    const hasImage = /\/Subtype\s*\/Image/.test(sample) || /\/XObject/.test(sample);
    const hasTextOps = /\b(BT|Tj|TJ|Tm)\b/.test(sample);
    return hasImage && !hasTextOps;
  }

  private extractTextStreamsSync(buffer: Buffer): string {
    try {
      const bufStr = buffer.toString('latin1');
      const textMatches: string[] = [];

      const textPattern = /BT[\s\S]*?ET/g;
      const matches = bufStr.match(textPattern) || [];

      for (const match of matches) {
        const stringPattern = /\(([^()]*)\)/g;
        let stringMatch;
        while ((stringMatch = stringPattern.exec(match)) !== null) {
          let text = stringMatch[1];
          text = text.replace(/\\/g, '');
          text = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ');
          if (text.trim().length > 0) {
            textMatches.push(text);
          }
        }
      }

      return textMatches.join(' ').trim();
    } catch (err) {
      this.logger.error(`[EXTRACT] Fallback text extraction failed: ${err}`);
      return '';
    }
  }

  async extractTextFromImage(filePath: string): Promise<string> {
    throw new BadRequestException(
      'Solo se permiten archivos PDF.',
    );
  }
}
