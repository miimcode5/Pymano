import { ContractData } from '@/types';
import { toPersianDigits, formatPriceTomans, formatJalaliDate } from '@/utils/formatters';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle } from 'docx';

export class ExportService {
  /**
   * Generates a formal DOCX Word file using the docx library
   */
  static async generateDocx(contract: ContractData): Promise<Blob> {
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            // Title Header
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'بسمه تعالی',
                  bold: true,
                  size: 28,
                  font: 'Tahoma',
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 200, after: 300 },
              children: [
                new TextRun({
                  text: contract.title || contract.template_title,
                  bold: true,
                  size: 32,
                  font: 'Tahoma',
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { after: 200 },
              children: [
                new TextRun({
                  text: `شماره شناسه قرارداد: ${contract.reference_no} | تاریخ تنظیم: ${formatJalaliDate(contract.created_at)}`,
                  bold: true,
                  size: 20,
                  font: 'Tahoma',
                }),
              ],
            }),

            // Parties Table
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'طرف اول (کارفرما): ', bold: true, font: 'Tahoma', size: 20 }),
                            new TextRun({ text: contract.parties.first_party.name, font: 'Tahoma', size: 20 }),
                          ],
                        }),
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'کد ملی / شناسه: ', bold: true, font: 'Tahoma', size: 18 }),
                            new TextRun({ text: contract.parties.first_party.national_id, font: 'Tahoma', size: 18 }),
                          ],
                        }),
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'شماره تماس: ', bold: true, font: 'Tahoma', size: 18 }),
                            new TextRun({ text: contract.parties.first_party.phone, font: 'Tahoma', size: 18 }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'طرف دوم (مجری/طراح): ', bold: true, font: 'Tahoma', size: 20 }),
                            new TextRun({ text: contract.parties.second_party.name, font: 'Tahoma', size: 20 }),
                          ],
                        }),
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'کد ملی / شناسه: ', bold: true, font: 'Tahoma', size: 18 }),
                            new TextRun({ text: contract.parties.second_party.national_id, font: 'Tahoma', size: 18 }),
                          ],
                        }),
                        new Paragraph({
                          alignment: AlignmentType.RIGHT,
                          children: [
                            new TextRun({ text: 'شماره تماس: ', bold: true, font: 'Tahoma', size: 18 }),
                            new TextRun({ text: contract.parties.second_party.phone, font: 'Tahoma', size: 18 }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),

            new Paragraph({ text: '', spacing: { before: 300 } }),

            // Financial & Project Details Summary
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { before: 200, after: 100 },
              children: [
                new TextRun({ text: 'مبلغ و مدت اجرای قرارداد:', bold: true, size: 22, font: 'Tahoma' }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { after: 300 },
              children: [
                new TextRun({
                  text: `مبلغ کل: ${formatPriceTomans(contract.financial.total_amount)} | مدت اجرا: ${toPersianDigits(contract.project.delivery_days)} روز کاری | مراحل ویرایش مجاز: ${toPersianDigits(contract.project.revision_stages)} مرحله`,
                  font: 'Tahoma',
                  size: 20,
                }),
              ],
            }),

            // Articles / Clauses
            ...contract.clauses
              .filter((c) => c.is_active)
              .flatMap((clause) => [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { before: 240, after: 80 },
                  children: [
                    new TextRun({
                      text: `${clause.number} — ${clause.title}`,
                      bold: true,
                      size: 22,
                      font: 'Tahoma',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { after: 160 },
                  children: [
                    new TextRun({
                      text: clause.content,
                      size: 20,
                      font: 'Tahoma',
                    }),
                  ],
                }),
              ]),

            // Signature & Cryptographic Verification Footer
            new Paragraph({ text: '', spacing: { before: 400 } }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'گواهی اصالت و امضای الکترونیک سامانه پیمانو (PEYMANO)',
                  bold: true,
                  size: 22,
                  font: 'Tahoma',
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: `کد هش یکتای سند (SHA-256): ${contract.document_hash || 'SHA256-PENDING'}`,
                  size: 16,
                  font: 'Courier New',
                }),
              ],
            }),
          ],
        },
      ],
    });

    return await Packer.toBlob(doc);
  }

  /**
   * Triggers file download in the browser
   */
  static downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Printable HTML Window for direct print or browser save to PDF
   */
  static printContract(contractElementId: string): void {
    const element = document.getElementById(contractElementId);
    if (!element) {
      window.print();
      return;
    }

    const printContents = element.innerHTML;
    const printWindow = window.open('', '', 'height=800,width=900');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <html dir="rtl" lang="fa">
        <head>
          <title>قرارداد پیمانو</title>
          <style>
            @page { size: A4; margin: 20mm; }
            body { font-family: Tahoma, 'Kalameh', sans-serif; direction: rtl; color: #000; background: #fff; padding: 10px; }
            h1, h2, h3 { font-family: Tahoma, 'Lahzeh', sans-serif; }
            .bg-white { background: #fff !important; }
            .text-black { color: #000 !important; }
            .border { border: 1px solid #ccc !important; }
          </style>
        </head>
        <body>
          ${printContents}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }
}
