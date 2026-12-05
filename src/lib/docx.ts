import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ContractPayload, ContractSignature } from './types';
import { buildSections, type DocMeta } from './document';
import { faDateTime, faNum } from './utils';

/**
 * DOCX generation runs entirely in the browser (no external document service).
 * Paragraphs are marked bidirectional and right-aligned so Word renders them RTL,
 * and the document references the official PEYMANO typefaces.
 */
const FONT_DISPLAY = 'Lahzeh';
const FONT_BODY = 'Kalameh';

const body = (text: string, opts: { bold?: boolean; size?: number; color?: string; spacing?: number } = {}) =>
  new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: { after: opts.spacing ?? 120, line: 340 },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        size: opts.size ?? 22,
        color: opts.color ?? '1B1714',
        font: FONT_BODY,
        rightToLeft: true,
      }),
    ],
  });

const heading = (text: string) =>
  new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 260, after: 120 },
    children: [new TextRun({ text, bold: true, size: 28, color: '17130F', font: FONT_DISPLAY, rightToLeft: true })],
  });

export async function buildContractDocx(
  payload: ContractPayload,
  meta: DocMeta,
  signatureNames: Record<string, string> = {},
): Promise<Blob> {
  const sections = buildSections(payload);
  const children: (Paragraph | Table)[] = [];

  children.push(
    new Paragraph({
      bidirectional: true,
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: 'پیمانو | PEYMANO', bold: true, size: 20, color: 'FF784D', font: FONT_DISPLAY })],
    }),
    new Paragraph({
      bidirectional: true,
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [new TextRun({ text: meta.title, bold: true, size: 40, color: '100F0E', font: FONT_DISPLAY, rightToLeft: true })],
    }),
    new Paragraph({
      bidirectional: true,
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      border: { bottom: { color: 'D8CFC6', size: 6, style: BorderStyle.SINGLE, space: 8 } },
      children: [
        new TextRun({
          text: `شماره سند: ${meta.reference}  |  نسخه: ${faNum(meta.version)}  |  تاریخ ایجاد: ${
            meta.createdAt ? faDateTime(meta.createdAt) : '—'
          }`,
          size: 18,
          color: '6A625B',
          font: FONT_BODY,
          rightToLeft: true,
        }),
      ],
    }),
  );

  for (const section of sections) {
    children.push(heading(section.title));
    for (const row of section.rows) {
      if (!row.value || row.value === '—') continue;
      children.push(
        new Paragraph({
          bidirectional: true,
          alignment: AlignmentType.RIGHT,
          spacing: { after: 90, line: 320 },
          children: [
            ...(row.label
              ? [new TextRun({ text: `${row.label}: `, bold: true, size: 21, color: '3A322C', font: FONT_BODY, rightToLeft: true })]
              : []),
            new TextRun({ text: row.value, size: 21, color: '1B1714', font: FONT_BODY, rightToLeft: true }),
          ],
        }),
      );
    }
    for (const p of section.paragraphs ?? []) {
      children.push(body(p, { size: 21 }));
    }
  }

  // Signatures table
  const sigRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: ['طرف قرارداد', 'نام', 'زمان تأیید الکترونیکی', 'اثر انگشت سند'].map(
        (t) =>
          new TableCell({
            shading: { fill: 'F1E9E2' },
            children: [
              new Paragraph({
                bidirectional: true,
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: t, bold: true, size: 18, font: FONT_BODY, rightToLeft: true })],
              }),
            ],
          }),
      ),
    }),
  ];
  const roles: { role: 'first_party' | 'second_party'; label: string }[] = [
    { role: 'first_party', label: 'طرف اول' },
    { role: 'second_party', label: 'طرف دوم' },
  ];
  for (const { role, label } of roles) {
    const sig = meta.signatures?.find((s) => s.party_role === role);
    sigRows.push(
      new TableRow({
        children: [label, sig ? signatureNames[sig.signer_id] ?? '—' : 'تأیید نشده', sig ? faDateTime(sig.signed_at) : '—', sig ? sig.document_hash.slice(0, 24) : '—'].map(
          (t) =>
            new TableCell({
              children: [
                new Paragraph({
                  bidirectional: true,
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: t, size: 17, font: FONT_BODY, rightToLeft: true })],
                }),
              ],
            }),
        ),
      }),
    );
  }

  children.push(heading('تأییدهای الکترونیکی'));
  for (const declaration of (meta.signatures ?? [])
    .map((s) => s.declaration_text)
    .filter((text): text is string => Boolean(text))) {
    children.push(
      new Paragraph({
        bidirectional: true,
        alignment: AlignmentType.RIGHT,
        spacing: { after: 80 },
        children: [new TextRun({ text: declaration, size: 18, font: FONT_BODY, rightToLeft: true, italics: true })],
      }),
    );
  }
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: sigRows,
    }),
  );

  children.push(
    new Paragraph({
      bidirectional: true,
      alignment: AlignmentType.RIGHT,
      spacing: { before: 260 },
      children: [
        new TextRun({
          text: `اثر انگشت (SHA-256) نسخه ${faNum(meta.version)}: ${meta.hash ?? '—'}`,
          size: 16,
          color: '6A625B',
          font: FONT_BODY,
          rightToLeft: true,
        }),
      ],
    }),
    new Paragraph({
      bidirectional: true,
      alignment: AlignmentType.RIGHT,
      children: [
        new TextRun({
          text: 'این سند توسط پلتفرم پیمانو تولید شده است. تأیید الکترونیکی در پیمانو به‌معنای امضای دیجیتال دارای گواهی رسمی نیست و اعتبار حقوقی آن باید در حوزه قضایی مربوط بررسی شود.',
          size: 15,
          color: '8A8079',
          font: FONT_BODY,
          rightToLeft: true,
        }),
      ],
    }),
  );

  const doc = new Document({
    creator: 'PEYMANO',
    title: meta.title,
    description: `قرارداد ${meta.reference}`,
    styles: {
      default: {
        document: { run: { font: FONT_BODY, size: 22 } },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1000, bottom: 1000, left: 900, right: 900 } },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function hasSignature(meta: DocMeta, role: 'first_party' | 'second_party'): boolean {
  return Boolean(meta.signatures?.some((s) => s.party_role === role));
}

export type { ContractSignature };
