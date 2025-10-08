import * as pdfjsLib from 'pdfjs-dist'
// @ts-expect-error: pdfjs-dist types lag behind for worker entry
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?worker&url'
import mammoth from 'mammoth'

// Bind worker at runtime for pdfjs
// eslint-disable-next-line @typescript-eslint/no-explicit-any
;(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfjsWorker

function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function isDocx(file: File): boolean {
  return (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.name.toLowerCase().endsWith('.docx')
  )
}

function isTxt(file: File): boolean {
  return file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')
}

async function extractFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise
  const numPages = pdf.numPages
  const textParts: string[] = []

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const pageText = content.items.map((item: any) => ('str' in item ? item.str : '')).join(' ')
    textParts.push(pageText)
  }
  return textParts.join('\n')
}

async function extractFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

async function extractFromTxt(file: File): Promise<string> {
  return await file.text()
}

export async function extractTextFromFiles(files: File[]): Promise<string> {
  if (!files.length) return ''
  const texts: string[] = []
  for (const file of files) {
    try {
      if (isPdf(file)) {
        texts.push(await extractFromPdf(file))
      } else if (isDocx(file)) {
        texts.push(await extractFromDocx(file))
      } else if (isTxt(file)) {
        texts.push(await extractFromTxt(file))
      } else {
        texts.push('')
      }
    } catch (err) {
      // Skip problematic files but continue
      // eslint-disable-next-line no-console
      console.error('Failed to extract from', file.name, err)
    }
  }
  return texts.filter(Boolean).join('\n\n')
}




