import { describe, it, expect } from 'vitest';
import { PDFParse } from 'pdf-parse';
import { renderSubmissionPdf } from '@/lib/pdf/renderSubmissionPdf';
import { PdfGenerationError } from '@/lib/pdf/errors';
import { testBrandAssets } from './testBrandAssets';
import type { PdfSubmissionInput } from '@/lib/pdf/types';

const assets = testBrandAssets();

async function textOf(bytes: Uint8Array): Promise<string> {
  const parser = new PDFParse({ data: Buffer.from(bytes) });
  const result = await parser.getText();
  return result.text;
}

const baseInput: PdfSubmissionInput = {
  copy: 'customer',
  documentNumber: 'QP-F-0412',
  documentRevision: 'C',
  submissionId: 'sub-1',
  status: 'under_review',
  submittedAt: '2026-10-27T09:14:00.000Z',
  sections: [
    {
      title: 'Wire bond',
      group: 'Standard assembly 1',
      fields: [{ label: 'Wire diameter', value: '1 mil' }],
    },
    { title: 'Die info', fields: [] },
  ],
};

describe('renderSubmissionPdf', () => {
  it('renders the document number, revision and copy label', async () => {
    const bytes = await renderSubmissionPdf(baseInput, assets);
    const text = await textOf(bytes);

    expect(text).toContain('QP-F-0412');
    expect(text).toContain('Rev C');
    expect(text).toContain('CUSTOMER COPY');
  });

  it('renders the brand header with the QP logo embedded and a title', async () => {
    const bytes = await renderSubmissionPdf(baseInput, assets);
    const text = await textOf(bytes);

    expect(text).toContain('Build Sheet');
    // Embedding the logo image is what would throw if the PNG failed to
    // decode; a successful save with a non-trivial size confirms it did.
    expect(bytes.byteLength).toBeGreaterThan(5000);
  });

  it('omits the document number and revision from the header when absent', async () => {
    const input: PdfSubmissionInput = { ...baseInput, documentNumber: null, documentRevision: null };
    const text = await textOf(await renderSubmissionPdf(input, assets));

    expect(text).not.toContain('Doc ');
    expect(text).not.toContain('Rev ');
    expect(text).toContain('Submitted 2026-10-27');
  });

  it('prints only filled sections, labelled with their build', async () => {
    const text = await textOf(await renderSubmissionPdf(baseInput, assets));

    expect(text).toContain('Standard assembly 1: Wire bond');
    expect(text).toContain('Wire diameter');
    expect(text).toContain('1 mil');
    expect(text).not.toContain('Die info');
  });

  it('wraps a long field value across lines without dropping words', async () => {
    const longValue = 'A very long review comment that needs to wrap across more than one printed line in the PDF';
    const input: PdfSubmissionInput = {
      ...baseInput,
      sections: [{ title: 'Notes', fields: [{ label: 'Comment', value: longValue }] }],
    };
    const text = await textOf(await renderSubmissionPdf(input, assets));

    expect(text.replace(/\s+/g, ' ')).toContain('A very long review comment');
    expect(text.replace(/\s+/g, ' ')).toContain('wrap across');
  });

  it('never crashes on characters outside WinAnsi, and substitutes known technical symbols with readable text', async () => {
    const input: PdfSubmissionInput = {
      ...baseInput,
      sections: [
        {
          title: 'Wire bond spec',
          fields: [
            { label: 'Resistance', value: 'R = 10 Ω, tolerance ≤ 5%' },
            { label: 'Travel', value: 'left → right, Δx ≥ 0' },
          ],
        },
      ],
    };

    const bytes = await renderSubmissionPdf(input, assets);
    const text = await textOf(bytes);

    expect(text).toContain('R = 10 ohm, tolerance <= 5%');
    expect(text).toContain('left -> right, deltax >= 0');
  });

  it('never crashes on emoji or CJK, even though the embedded font passes them through rather than falling back to ?', async () => {
    const input: PdfSubmissionInput = {
      ...baseInput,
      sections: [{ title: 'Notes', fields: [{ label: 'Notes', value: 'rush order, drawing 漢字' }] }],
    };

    const bytes = await renderSubmissionPdf(input, assets);
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  it('omits internal fields from the customer copy', async () => {
    const input: PdfSubmissionInput = { ...baseInput, reviewNotes: 'Secret note', reviewedByEmail: 'reviewer@qp.example' };
    const text = await textOf(await renderSubmissionPdf(input, assets));

    expect(text).not.toContain('Secret note');
    expect(text).not.toContain('Internal review');
  });

  it('includes review notes and reviewer on the internal copy', async () => {
    const input: PdfSubmissionInput = {
      ...baseInput,
      copy: 'internal',
      reviewNotes: 'Looks good',
      reviewedByEmail: 'reviewer@qp.example',
    };
    const text = await textOf(await renderSubmissionPdf(input, assets));

    expect(text).toContain('INTERNAL COPY');
    expect(text).toContain('Internal review');
    expect(text).toContain('Looks good');
    expect(text).toContain('reviewer@qp.example');
  });

  it('falls back to the raw status string for one the label map does not know', async () => {
    const input: PdfSubmissionInput = { ...baseInput, copy: 'internal', status: 'archived' };
    const text = await textOf(await renderSubmissionPdf(input, assets));

    expect(text).toContain('archived');
  });

  it('always includes the internal review section with at least the status, by its label not its raw value', async () => {
    const input: PdfSubmissionInput = { ...baseInput, copy: 'internal' };
    const bytes = await renderSubmissionPdf(input, assets);
    const text = await textOf(bytes);

    expect(text).toContain('Internal review');
    expect(text).toContain('Under review');
    expect(text).not.toContain('under_review');
  });

  it('flows onto a second page when a submission has many filled fields', async () => {
    const manyFields = Array.from({ length: 60 }, (_, i) => ({
      label: `Field ${i}`,
      value: `Value ${i}`,
    }));
    const input: PdfSubmissionInput = {
      ...baseInput,
      sections: [{ title: 'Big section', fields: manyFields }],
    };

    const bytes = await renderSubmissionPdf(input, assets);
    const parser = new PDFParse({ data: Buffer.from(bytes) });
    const info = await parser.getInfo();

    expect(info.total).toBeGreaterThan(1);
  });

  it('keeps the output well under the 2MB limit', async () => {
    const bytes = await renderSubmissionPdf(baseInput, assets);
    expect(bytes.byteLength).toBeLessThan(2 * 1024 * 1024);
  });

  it('wraps a generation failure in a PdfGenerationError and keeps the cause', async () => {
    const boom = new Error('pdf-lib exploded');
    const failingInput = {
      ...baseInput,
      get sections(): never {
        throw boom;
      },
    } as unknown as PdfSubmissionInput;

    await expect(renderSubmissionPdf(failingInput, assets)).rejects.toThrow(PdfGenerationError);
    try {
      await renderSubmissionPdf(failingInput, assets);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PdfGenerationError);
      expect((error as PdfGenerationError).cause).toBe(boom);
    }
  });
});
