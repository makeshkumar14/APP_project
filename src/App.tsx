import React, { useMemo, useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { extractTextFromFiles } from './utils/extractText'
import { generateQuiz } from './utils/generateQuiz'

export type QuizQuestion = {
  id: string
  question: string
  choices: string[]
  answerIndex: number
}

function App() {
  const [extractedText, setExtractedText] = useState<string>('')
  const [isExtracting, setIsExtracting] = useState<boolean>(false)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [error, setError] = useState<string | null>(null)

  const canGenerate = useMemo(() => extractedText.trim().length > 40, [extractedText])

  async function handleFilesSelected(files: File[]) {
    setError(null)
    setIsExtracting(true)
    try {
      const text = await extractTextFromFiles(files)
      setExtractedText(text)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to extract text')
    } finally {
      setIsExtracting(false)
    }
  }

  function handleGenerateQuiz() {
    const generated = generateQuiz(extractedText, { numQuestions: 8 })
    setQuestions(generated)
  }

  function handleDownloadJSON() {
    const blob = new Blob([JSON.stringify({ questions }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quiz.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Notes2Quiz</h1>
        <p>Upload your notes (PDF, DOCX, TXT) to generate practice quizzes.</p>
      </header>

      <section className="card">
        <h2>1. Upload Notes</h2>
        <FileUpload accept={["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]} onFilesSelected={handleFilesSelected} />
        {isExtracting && <p className="muted">Extracting text…</p>}
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>2. Extracted Text</h2>
        <textarea
          placeholder="Extracted text will appear here..."
          value={extractedText}
          onChange={(e) => setExtractedText(e.target.value)}
          rows={10}
        />
        <div className="actions">
          <button onClick={handleGenerateQuiz} disabled={!canGenerate}>Generate Quiz</button>
        </div>
      </section>

      <section className="card">
        <h2>3. Quiz</h2>
        {questions.length === 0 ? (
          <p className="muted">No questions yet. Generate from the extracted text above.</p>
        ) : (
          <div className="quiz-list">
            {questions.map((q, idx) => (
              <div key={q.id} className="quiz-item">
                <div className="quiz-q">
                  <strong>Q{idx + 1}.</strong> {q.question}
                </div>
                <ol className="quiz-choices" type="A">
                  {q.choices.map((c, i) => (
                    <li key={i} className={i === q.answerIndex ? 'correct' : undefined}>{c}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
        <div className="actions">
          <button onClick={handleDownloadJSON} disabled={questions.length === 0}>Download JSON</button>
        </div>
      </section>

      <footer className="footer">
        <span>Built with React + Vite. Client-side only.</span>
      </footer>
    </div>
  )
}

export default App



