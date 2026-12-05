import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

/** Renders the on-screen contract sheet (already styled, RTL, real fonts) to a
 *  multi-page A4 PDF. Everything happens locally in the browser. */
export async function exportElementToPdf(element: HTMLElement, filename: string): Promise<void> {
  await document.fonts.ready
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
  })
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imageHeight = (canvas.height * pageWidth) / canvas.width
  const imageData = canvas.toDataURL('image/jpeg', 0.94)

  let rendered = 0
  pdf.addImage(imageData, 'JPEG', 0, 0, pageWidth, imageHeight)
  rendered += pageHeight
  while (rendered < imageHeight) {
    pdf.addPage()
    pdf.addImage(imageData, 'JPEG', 0, -rendered, pageWidth, imageHeight)
    rendered += pageHeight
  }
  pdf.save(filename)
}
