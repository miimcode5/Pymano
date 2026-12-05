import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import { saveAs } from 'file-saver'
import { asset } from './config'
import { faDate, toFa } from './format'
import { templateTitles } from './templates'
import type { Contract, ContractSignature } from './types'

const TITLES = templateTitles()

function p(text: string, opts: { bold?: boolean; size?: number; heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel]; font?: string } = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    heading: opts.heading,
    spacing: { after: 120, line: 360 },
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        size: opts.size ?? 22,
        font: opts.font ?? 'Kalameh',
        rightToLeft: true,
      }),
    ],
  })
}

function labelRow(label: string, value: string) {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 28, type: WidthType.PERCENTAGE },
        shading: { fill: 'F6F1EA' },
        children: [p(label, { size: 18, bold: true })],
      }),
      new TableCell({
        width: { size: 72, type: WidthType.PERCENTAGE },
        children: [p(value || '—', { size: 19 })],
      }),
    ],
  })
}

export async function exportContractDocx(contract: Contract, signatures: ContractSignature[]): Promise<void> {
  const d = contract.data
  let logo: ArrayBuffer | null = null
  try {
    const res = await fetch(asset('logo/peymano-logo-dark-1024.png'))
    logo = await res.arrayBuffer()
  } catch {
    logo = null
  }

  const headerChildren: Paragraph[] = []
  if (logo) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new ImageRun({ data: new Uint8Array(logo), transformation: { width: 120, height: 124 }, type: 'png' })],
      }),
    )
  }
  headerChildren.push(
    p(`قرارداد ${TITLES[d.template_slug]?.replace('قرارداد ', '') ?? contract.title}`, {
      bold: true,
      size: 34,
      heading: HeadingLevel.HEADING_1,
      font: 'Lahzeh',
    }),
    p(`شماره سند: ${contract.reference} · نسخه ${toFa(contract.version)} · تاریخ تنظیم: ${faDate(contract.created_at)}`, { size: 17 }),
    p(
      `این قرارداد در سامانه پیمانو میان طرفین زیر منعقد شد. موضوع قرارداد: ${d.project.title || TITLES[d.template_slug]}.`,
      { size: 20 },
    ),
  )

  const partiesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'E7E1D9' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E7E1D9' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'E7E1D9' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'E7E1D9' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'EFE9E1' },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'EFE9E1' },
    },
    rows: [
      new TableRow({
        children: [new TableCell({ children: [p('طرف اول', { bold: true, size: 18 })] }), new TableCell({ children: [p('طرف دوم', { bold: true, size: 18 })] })],
      }),
      new TableRow({
        children: [
          new TableCell({ children: [p(d.parties.first.name || '—', { size: 19, bold: true }), p(d.parties.first.title, { size: 17 }), p(d.parties.first.email, { size: 17 })] }),
          new TableCell({ children: [p(d.parties.second.name || '—', { size: 19, bold: true }), p(d.parties.second.title, { size: 17 }), p(d.parties.second.email, { size: 17 })] }),
        ],
      }),
    ],
  })

  const projectTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      labelRow('عنوان پروژه', d.project.title),
      labelRow('شرح پروژه', d.project.description),
      labelRow('دامنه کار', d.project.scope),
      labelRow('تحویل‌شدنی‌ها', d.project.deliverables),
      labelRow('تعداد بازبینی', d.project.revisions ? `${toFa(d.project.revisions)} مرحله` : '—'),
      labelRow('تاریخ شروع', d.project.start_date ? faDate(d.project.start_date) : '—'),
      labelRow('مهلت تحویل', d.project.deadline ? faDate(d.project.deadline) : '—'),
      ...(d.project.notes ? [labelRow('توضیحات', d.project.notes)] : []),
    ],
  })

  const financialTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      labelRow('مبلغ کل', `${d.financial.amount.toLocaleString('fa-IR')} ${d.financial.currency === 'IRR' ? 'ریال' : 'تومان'}`),
      labelRow('پیش‌پرداخت', `${d.financial.deposit.toLocaleString('fa-IR')} ${d.financial.currency === 'IRR' ? 'ریال' : 'تومان'}`),
      labelRow('روش پرداخت', d.financial.method),
      labelRow('شرایط پرداخت', d.financial.terms),
      ...d.financial.installments
        .filter((i) => i.amount > 0)
        .map((i, idx) => labelRow(i.label || `قسط ${toFa(idx + 1)}`, `${i.amount.toLocaleString('fa-IR')} · سررسید ${i.due ? faDate(i.due) : '—'}`)),
    ],
  })

  const clauseChildren: Paragraph[] = d.clauses
    .filter((c) => c.enabled)
    .flatMap((c, i) => [p(`${toFa(i + 1)}. ${c.title}`, { bold: true, size: 21 }), p(c.body, { size: 19 })])

  const signatureRows = (['first', 'second'] as const).map((role) => {
    const sig = signatures.find((s) => s.role === role && s.version === contract.version)
    const name = role === 'first' ? d.parties.first.name : d.parties.second.name
    return labelRow(
      role === 'first' ? 'طرف اول' : 'طرف دوم',
      sig ? `${name} — تأیید شده در ${faDate(sig.signed_at)} — هش: ${sig.document_hash.slice(0, 24)}…` : `${name || '—'} — در انتظار تأیید`,
    )
  })

  const doc = new Document({
    creator: 'PEYMANO',
    title: contract.title,
    description: `قرارداد ${contract.reference}`,
    styles: {
      default: {
        document: { run: { font: 'Kalameh', size: 20 } },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1000, bottom: 1000, left: 900, right: 900 } },
        },
        children: [
          ...headerChildren,
          p('۱. طرفین قرارداد', { bold: true, size: 24, font: 'Lahzeh', heading: HeadingLevel.HEADING_2 }),
          partiesTable,
          p('۲. اطلاعات پروژه', { bold: true, size: 24, font: 'Lahzeh', heading: HeadingLevel.HEADING_2 }),
          projectTable,
          p('۳. شرایط مالی', { bold: true, size: 24, font: 'Lahzeh', heading: HeadingLevel.HEADING_2 }),
          financialTable,
          p('۴. بندهای قرارداد', { bold: true, size: 24, font: 'Lahzeh', heading: HeadingLevel.HEADING_2 }),
          ...clauseChildren,
          p('۵. تأیید الکترونیکی', { bold: true, size: 24, font: 'Lahzeh', heading: HeadingLevel.HEADING_2 }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: signatureRows }),
          p(
            'این سند در سامانه پیمانو به‌صورت الکترونیکی تأیید شده است. رکورد تأیید شامل شناسه کاربر، زمان سرور و اثر انگشت SHA-256 نسخه است. ارزش اثباتی این روش به حوزه قضایی مربوطه بستگی دارد.',
            { size: 15 },
          ),
          p(`اثر انگشت سند: ${contract.document_hash ?? 'در انتظار تأیید نهایی'}`, { size: 15 }),
          p('صادرشده توسط پیمانو | PEYMANO', { size: 14 }),
        ],
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  saveAs(blob, `${contract.reference}-peymano.docx`)
}
