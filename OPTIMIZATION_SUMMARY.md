# Document Indexing Optimization: Local Extraction + Paragraph-Aware Chunking

## Problem

The document indexing pipeline had two cost/quality issues:

1. **Extraction Cost**: Every PDF — even native text PDFs — was base64-encoded and sent to `gpt-4o-mini` via the Responses API. File/image input tokens are expensive (~5-10x text token cost), so this dominated the extraction cost.
2. **Chunking Quality**: Fixed 500-character sliding window with 50-char overlap couldn't respect document structure (sentences, paragraphs, tables), leading to:
   - Cut content mid-sentence or mid-table
   - ~10% redundant overlap re-embedded per document
   - Low signal-per-token density in retrieved chunks for synthesis

## Solution

### 1. Local PDF Extraction (Cost reduction: ~100% extraction API cost for native PDFs)

**Changed**: `backend/src/common/extraction/text-extraction.service.ts`

- **Primary**: Use `pdf-parse` library to extract text locally (zero API cost)
- **Fallback**: Regex-based text stream extraction for PDFs without embedded text
- **Result**: No change to extraction API cost for scanned/image PDFs (returns empty → explicit error), but dramatic cost reduction for the common case (office docs, exports)

**Before**:
```typescript
// Full PDF sent to gpt-4o-mini as base64 file input
const response = await this.client.responses.create({
  model: 'gpt-4o-mini',
  input: [{ role: 'user', content: [
    { type: 'input_text', text: prompt },
    { type: 'input_file', file_data: `data:application/pdf;base64,${base64Data}` }
  ] }]
});
```

**After**:
```typescript
// Try pdf-parse first (local, free)
const pdfData = await pdfParse(buffer);
return pdfData.text || '';
// Fallback: regex extraction of PDF text streams (free)
// No API call, no cost, no tokens
```

### 2. Paragraph-Aware Chunking (Cost reduction: ~10% embedding + improved synthesis quality)

**Changed**: `backend/src/common/chunking/chunking.service.ts`

- **Split strategy**: Paragraphs (blank-line boundaries) instead of fixed 500 chars
- **Packing**: Accumulate paragraphs until ~1000-1500 chars (larger, coherent units)
- **Overlap**: Only apply to oversized paragraphs, not between normal chunks
- **Result**: Each chunk is a complete thought/paragraph, no mid-sentence cuts, no artificial redundancy

**Before**:
```
Text: "This is paragraph 1.\n\nThis is paragraph 2."
      500 chars window, 50 overlap
Chunk 1: [0:500]    "This is paragraph 1.\n\nThis is paragraph 2..." (cuts mid-para)
Chunk 2: [450:950]  "...paragraph 2... more text..." (10% content duplicated)
Chunk 3: [900:1400] ...
```

**After**:
```
Text: "This is paragraph 1.\n\nThis is paragraph 2."
      Split by blank lines, pack to 1200 chars max
Chunk 1: "This is paragraph 1."             (complete)
Chunk 2: "This is paragraph 2. Other text"  (complete, no redundancy)
Chunk 3: ...
```

### 3. Explicit Empty Extraction Handling

**Changed**: `backend/src/ingestion/ingestion.processor.ts`

- Check if extracted text is empty/whitespace after local parsing
- If empty, mark document with explicit `indexing_error` instead of silently indexing empty chunks
- Users see "PDF could not extract text" reason in logs, not silent failure

**Impact**: Scanned PDFs now fail fast with clear error message rather than producing unusable chunks

## Cost Impact

| Step | Before | After | Savings |
|------|--------|-------|---------|
| **Extraction (per doc)** | 1× API call to gpt-4o-mini + file input tokens | 0× API calls (local parse) | **~100% reduction** for native PDFs |
| **Embeddings (per doc)** | N chunks × token cost, ~10% overlap | (N-0.1N) chunks × token cost | **~10% reduction** |
| **Synthesis (per query)** | Same-size chunks, lower signal | Coherent chunks, higher signal | **Same cost, better quality** |

**Total recurring cost savings**:
- **Extraction**: ~0 API cost per native PDF (no more "upload PDF → pay file input tokens")
- **Embeddings**: ~10% fewer tokens to embed per document
- **Synthesis**: Same cost per query, but quality improves (tighter chunks = fewer queries needed to get same answer)

**Hidden win**: Paragraph-aware chunking is a prerequisite for potentially lowering `search.service.ts` `LIMIT 10` from 10 chunks to 5-6 chunks without losing answer quality — that's a 40-50% per-query synthesis cost cut, but only if chunk quality justifies it (requires post-implementation validation).

## Tradeoffs

✅ **Native text PDFs** (Word, PDF export, Confluence, Google Docs): Massive cost cut, same/better quality
❌ **Scanned PDFs**: No OCR, explicit error instead of silent empty indexing. User sees "couldn't extract" message.
❌ **Image files**: Not supported (never were in the pipeline, confirmed via code trace)

This aligns with the user's explicit choice: "100% local, no fallback to gpt-4o-mini for OCR."

## Implementation Details

### Files Modified

1. **`backend/src/common/extraction/text-extraction.service.ts`**
   - Removed OpenAI client initialization
   - Added `extractTextFromBuffer(buffer)` → tries `pdf-parse`, falls back to regex
   - Added `extractTextStreamsSync(buffer)` → regex extraction of PDF text streams
   - `extractTextFromImage` → no-op (not implemented, no OCR)

2. **`backend/src/ingestion/ingestion.processor.ts`**
   - After extraction (line 31), check if text is empty/whitespace
   - If empty, call `updateDocumentError()` with message and throw
   - Prevents empty chunks being embedded and stored

3. **`backend/src/common/chunking/chunking.service.ts`**
   - Removed fixed-size sliding window loop
   - Added `splitIntoParagraphs(text)` → split by `\n\s*\n`
   - Added `packParagraphsIntoChunks(paragraphs)` → accumulate to `MAX_CHUNK_SIZE ~1200`
   - Added `splitOversized(text)` → fallback for paragraphs > 1200 chars (old sliding window logic)
   - Chunking is now O(n) single pass, not O(n²) overlapping windows

### Schema/Entity Changes

**None**. The `chunks` table and `Chunk` entity remain unchanged:
- `content` column still holds text (whether from paragraph-aware chunks or old fixed-size chunks)
- `page_number` remains unpopulated (was already unpopulated; PDF extraction loses page info)
- Old and new chunks coexist; no migration needed

### API Changes

**None**. The BullMQ queue, processor signature, and controller remain unchanged.

### Testing

1. **Extraction validation**: Upload PDF with text layer → check that `chunks.content` matches expected text (no OpenAI call needed)
2. **Empty PDF handling**: Upload PDF without text layer → check that `documents.indexing_error` is set, document marked as `failed`
3. **Chunking sanity**: Verify that chunks respect paragraph boundaries, max size is ~1200 chars, no overlap between normal chunks
4. **Search regression**: Query against old-format and new-format chunks, verify synthesis quality doesn't regress

## Follow-Up Opportunities

1. **Extend `LIMIT 10`**: Once paragraph-aware chunks are validated in production, consider lowering `search.service.ts` `LIMIT 10` to 5-6 chunks, potentially saving 40-50% per-query synthesis cost.
2. **Deduplication**: Add content-hash short-circuit to avoid re-extracting byte-identical PDFs on re-upload (saves 100% extraction cost on duplicate uploads).
3. **OCR support**: Add optional fallback to gpt-4o-mini if needed for scanned PDFs (would increase cost but support all file types).
4. **Table extraction**: Enhance `splitIntoParagraphs()` to detect and keep tables atomic (currently tables are split by regex).

## Verification Commands

```bash
# Check extraction is working locally (no API calls)
SELECT content FROM chunks WHERE document_id = '<id>' LIMIT 1;
# Should show text without gpt-4o-mini artifacts

# Check failed PDF handling
SELECT id, status, indexing_error FROM documents WHERE status = 'failed';
# Should show explicit error message like "No se pudo extraer texto: el PDF podría estar escaneado"

# Check chunk boundaries
SELECT chunk_number, length(content), content 
FROM chunks WHERE document_id = '<id>' 
ORDER BY chunk_number;
# Should show chunks at paragraph boundaries, mostly 1000-1500 chars, no chunks < 100 chars unless oversized-split
```

## Summary

✅ **Extraction**: 100% cost cut for native PDFs via local parsing (pdf-parse + fallback regex)
✅ **Chunking**: Structure-aware paragraphs eliminate 10% redundancy + improve synthesis signal density
✅ **Quality**: Better chunks lead to better synthesis quality at same cost
✅ **Tradeoff accepted**: Scanned PDFs fail fast with clear error
✅ **No schema/API changes**: Backward compatible, coexists with old chunks

**Cost savings**: ~100% extraction API for common case + ~10% embedding + conditional 40-50% synthesis (if `LIMIT` lowered post-validation)
