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
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([])
  const [submitted, setSubmitted] = useState<boolean>(false)
  const [score, setScore] = useState<number>(0)
  const [step, setStep] = useState<1 | 2>(1)

  const canGenerate = useMemo(() => extractedText.trim().length > 40, [extractedText])

  async function handleFilesSelected(files: File[]) {
    setError(null)
    setIsExtracting(true)
    try {
      const text = await extractTextFromFiles(files)
      setExtractedText(text)
      const generated = generateQuiz(text, { numQuestions: 10 })
      setQuestions(generated)
      setSelectedAnswers(new Array(generated.length).fill(-1))
      setSubmitted(false)
      setScore(0)
      setStep(1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to extract text')
    } finally {
      setIsExtracting(false)
    }
  }

  // Removed manual Generate flow; quiz is auto-generated after upload

  function handleDownloadJSON() {
    const blob = new Blob([JSON.stringify({ questions }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quiz.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleSelect(idx: number, choiceIdx: number) {
    if (submitted) return
    setSelectedAnswers((prev) => {
      const next = [...prev]
      next[idx] = choiceIdx
      return next
    })
  }

  function handleSubmit() {
    if (questions.length === 0) return
    let s = 0
    for (let i = 0; i < questions.length; i++) {
      if (selectedAnswers[i] === questions[i].answerIndex) s++
    }
    setScore(s)
    setSubmitted(true)
  }

  function handleReset() {
    setSelectedAnswers(new Array(questions.length).fill(-1))
    setSubmitted(false)
    setScore(0)
  }

  function handleStartQuiz() {
    setSubmitted(false)
    setScore(0)
    setStep(2)
  }

  return (
    <div className="container">
      <header className="header anim-fade-up" style={{ ['--delay' as any]: '0ms' }}>
        <h1>Notes2Quiz</h1>
        <p>Upload your notes (PDF, DOCX, TXT) to generate practice quizzes.</p>
      </header>

      <section className="card anim-fade-up" style={{ ['--delay' as any]: '80ms' }}>
        <h2>1. Upload & Start</h2>
        <FileUpload accept={["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]} onFilesSelected={handleFilesSelected} />
        {isExtracting && (
          <p className="muted anim-fade-in" style={{ display: 'flex', alignItems: 'center', gap: 8, ['--delay' as any]: '0ms' }}>
            <span className="spinner" /> Extracting text…
          </p>
        )}
        {error && <p className="error anim-fade-in">{error}</p>}
        <div className="actions">
          <button onClick={handleStartQuiz} disabled={questions.length === 0}>Start Quiz</button>
        </div>
      </section>

      {/* Removed Extracted Text section per request */}

      {step === 2 && (
        <section className="card anim-fade-up" style={{ ['--delay' as any]: '240ms' }}>
          <h2>2. Quiz</h2>
          {questions.length === 0 ? (
            <p className="muted anim-fade-in">No questions yet. Upload notes on Page 1.</p>
          ) : (
            <div className="quiz-list">
            {submitted && (
              <div className="results anim-fade-in">
                <div className="results-score">Score: {score} / {questions.length}</div>
                <ol className="results-list">
                  {questions.map((q, i) => {
                    const isCorrect = selectedAnswers[i] === q.answerIndex
                    return (
                      <li key={q.id} className={isCorrect ? 'results-correct' : 'results-wrong'}>
                        Q{i + 1}: {isCorrect ? 'Correct' : 'Wrong'}
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="quiz-item"
                style={{ ['--delay' as any]: `${idx * 60}ms` }}
              >
                <div className="quiz-q">
                  <strong>Q{idx + 1}.</strong> {q.question}
                </div>
                <ol className="quiz-choices" type="A">
                  {q.choices.map((c, i) => {
                    const isSelected = selectedAnswers[idx] === i
                    const isCorrect = submitted && i === q.answerIndex
                    const isWrongSelected = submitted && isSelected && !isCorrect
                    const className = isCorrect
                      ? 'correct'
                      : isWrongSelected
                        ? 'wrong'
                        : isSelected
                          ? 'selected'
                          : undefined
                    return (
                      <li
                        key={i}
                        className={className}
                        onClick={() => handleSelect(idx, i)}
                        role="button"
                        aria-pressed={isSelected}
                      >
                        {c}
                      </li>
                    )
                  })}
                </ol>
              </div>
            ))}
            </div>
          )}
          <div className="actions">
            <button onClick={handleDownloadJSON} disabled={questions.length === 0}>Download JSON</button>
            <button onClick={handleSubmit} disabled={questions.length === 0 || submitted || selectedAnswers.some((v) => v === -1)}>Submit Quiz</button>
            <button onClick={handleReset} disabled={questions.length === 0}>Reset</button>
          </div>
        </section>
      )}

      <footer className="footer anim-fade-in" style={{ ['--delay' as any]: '400ms' }}>
        <span>Built with React + Vite. Client-side only.</span>
      </footer>
    </div>
  )
}

export default App



