import React, { useEffect, useMemo, useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { extractTextFromFiles } from './utils/extractText'
import { generateQuiz } from './utils/generateQuiz'
import { fetchQuizFromApi, shuffleQuiz } from './utils/api'
import { addHistory, getHistoryByUser, getUser, upsertUser, type QuizHistoryItem } from './utils/db'

export type QuizQuestion = {
  id: string
  question: string
  choices: string[]
  answerIndex: number
}

type Page = 'login' | 'home' | 'attend-test' | 'result' | 'profile' | 'settings'

function App() {
  const [extractedText, setExtractedText] = useState<string>('')
  const [isExtracting, setIsExtracting] = useState<boolean>(false)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState<boolean>(false)
  const [submitted, setSubmitted] = useState<boolean>(false)
  const [answers, setAnswers] = useState<Record<string, number | null>>({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false)
  const [authUsername, setAuthUsername] = useState<string>('')
  const [authPassword, setAuthPassword] = useState<string>('')
  const [uploadOk, setUploadOk] = useState<boolean>(false)
  const [currentPage, setCurrentPage] = useState<Page>('login')
  const [pageHistory, setPageHistory] = useState<Page[]>(['login'])
  const [history, setHistory] = useState<QuizHistoryItem[]>([])
  const [desiredNumQuestions, setDesiredNumQuestions] = useState<number>(12)
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')

  const canGenerate = useMemo(() => extractedText.trim().length > 40, [extractedText])

  // Navigation functions
  function navigateToPage(page: Page) {
    setPageHistory(prev => [...prev, page])
    setCurrentPage(page)
  }

  function handleBack() {
    if (pageHistory.length > 1) {
      const newHistory = [...pageHistory]
      newHistory.pop() // Remove current page
      setPageHistory(newHistory)
      setCurrentPage(newHistory[newHistory.length - 1])
    }
  }

  function handleLogout() {
    setIsLoggedIn(false)
    setAuthUsername('')
    setAuthPassword('')
    setCurrentPage('login')
    setPageHistory(['login'])
    setQuestions([])
    setAnswers({})
    setIsTesting(false)
    setSubmitted(false)
    setExtractedText('')
    setUploadOk(false)
    setError(null)
    try { localStorage.removeItem('n2q_user') } catch {}
  }

  // Do not prefill username from previous session; keep login empty
  useEffect(() => {
    try { localStorage.removeItem('n2q_user') } catch {}
  }, [])

  // File handling
  async function handleFilesSelected(files: File[]) {
    setError(null)
    setIsExtracting(true)
    try {
      const text = await extractTextFromFiles(files)
      setExtractedText(text)
      setUploadOk(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to extract text')
    } finally {
      setIsExtracting(false)
    }
  }

  // Quiz generation
  async function handleGenerateQuiz() {
    setError(null)
    let generated: QuizQuestion[] = []

    try {
      try {
        const approxSentences = Math.max(1, extractedText.split(/[.!?]+\s+/).length)
        const desiredNum = Math.min(50, Math.max(1, Math.min(desiredNumQuestions, Math.floor(approxSentences * 0.95))))
        generated = await fetchQuizFromApi({ text: extractedText, numQuestions: desiredNum, difficulty })
      } catch (e) {
        const approxSentences = Math.max(1, extractedText.split(/[.!?]+\s+/).length)
        const desiredNum = Math.min(50, Math.max(1, Math.min(desiredNumQuestions, Math.floor(approxSentences * 0.95))))
        const fallback = generateQuiz(extractedText, { numQuestions: desiredNum, difficulty })
        generated = fallback
      }
      const shuffled = shuffleQuiz(generated)
      setQuestions(shuffled)
      setIsTesting(false)
      setSubmitted(false)
      setAnswers({})
      navigateToPage('attend-test')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz')
    }
  }

  // Quiz handling
  function handleStartTest() {
    const initial: Record<string, number | null> = {}
    for (const q of questions) initial[q.id] = null
    setAnswers(initial)
    setSubmitted(false)
    setIsTesting(true)
    setCurrentQuestionIndex(0)
  }

  function handleSelect(qid: string, choiceIndex: number) {
    if (submitted) return
    setAnswers((prev) => ({ ...prev, [qid]: choiceIndex }))
  }

  function handleSubmitTest() {
    setSubmitted(true)
    navigateToPage('result')
    // Save quiz history
    try {
      if (authUsername && questions.length > 0) {
        const item: QuizHistoryItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          username: authUsername,
          timestamp: Date.now(),
          score: questions.reduce((acc, q) => acc + ((answers[q.id] ?? -1) === q.answerIndex ? 1 : 0), 0),
          totalQuestions: questions.length,
          questionsSnapshot: questions.map(q => ({ id: q.id, question: q.question, choices: q.choices, answerIndex: q.answerIndex })),
          selectedAnswers: { ...answers }
        }
        addHistory(item).then(() => {
          getHistoryByUser(authUsername).then(setHistory).catch(() => {})
        }).catch(() => {})
      }
    } catch {}
  }

  function handleRetake() {
    const reset: Record<string, number | null> = {}
    for (const q of questions) reset[q.id] = null
    setAnswers(reset)
    setSubmitted(false)
    setIsTesting(true)
    navigateToPage('attend-test')
  }

  function handleExitTest() {
    setIsTesting(false)
    setSubmitted(false)
    setAnswers({})
    navigateToPage('home')
  }

  // Results handling
  function buildReadableResults(): { text: string; html: string } {
    const lines: string[] = []
    lines.push(`Quiz Results`)
    lines.push(`Score: ${numCorrect} / ${totalQuestions}`)
    lines.push('')
    questions.forEach((q, idx) => {
      const selected = answers[q.id]
      const letters = ['A', 'B', 'C', 'D', 'E', 'F']
      lines.push(`Q${idx + 1}. ${q.question}`)
      q.choices.forEach((c, i) => {
        const marker = i === q.answerIndex ? '(Correct)' : (selected === i ? '(Your answer)' : '')
        const letter = letters[i] || String(i + 1)
        lines.push(`  ${letter}. ${c} ${marker}`.trimEnd())
      })
      if (selected == null) {
        lines.push('  (No answer selected)')
      }
      lines.push('')
    })
    const text = lines.join('\n')

    const escape = (s: string) => s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Quiz Results</title>
    <style>
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; padding: 24px; color: #111; }
      h1 { margin: 0 0 8px; }
      .score { margin: 0 0 24px; color: #333; }
      .q { margin: 0 0 4px; font-weight: 600; }
      .choice { margin: 0 0 2px 16px; }
      .correct { color: #0a7f3c; font-weight: 600; }
      .yours { color: #1a4d9e; }
      .none { color: #666; font-style: italic; margin-left: 16px; }
      @media print { button { display: none; } }
    </style>
  </head>
  <body>
    <button onclick="window.print()">Print / Save as PDF</button>
    <h1>Quiz Results</h1>
    <p class="score">Score: ${numCorrect} / ${totalQuestions}</p>
    ${questions.map((q, idx) => {
      const selected = answers[q.id]
      const letters = ['A','B','C','D','E','F']
      return `
        <div class="item">
          <div class="q">Q${idx + 1}. ${escape(q.question)}</div>
          <div>
            ${q.choices.map((c, i) => {
              const isCorrect = i === q.answerIndex
              const isSelected = selected === i
              const cls = isCorrect ? 'correct' : (isSelected ? 'yours' : '')
              const letter = letters[i] || String(i + 1)
              const suffix = isCorrect ? ' (Correct)' : (isSelected ? ' (Your answer)' : '')
              return `<div class="choice ${cls}">${letter}. ${escape(c)}${suffix}</div>`
            }).join('')}
            ${selected == null ? '<div class="none">(No answer selected)</div>' : ''}
          </div>
        </div>`
    }).join('')}
  </body>
</html>`

    return { text, html }
  }

  function handleDownloadTxt() {
    const { text } = buildReadableResults()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quiz_results.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleDownloadPdf() {
    const { html } = buildReadableResults()
    const w = window.open('', '_blank', 'noopener,noreferrer')
    if (!w) return
    w.document.open()
    w.document.write(html.replace('</body>', '<script>try{window.print()}catch(e){}</script></body>'))
    w.document.close()
    try { w.focus() } catch {}
  }

  const totalQuestions = questions.length
  const numCorrect = useMemo(() => {
    if (!submitted) return 0
    return questions.reduce((acc, q) => acc + ((answers[q.id] ?? -1) === q.answerIndex ? 1 : 0), 0)
  }, [submitted, questions, answers])

  // Sidebar component
  const Sidebar = () => (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Notes2Quiz</h2>
      </div>
      <nav className="sidebar-nav">
        <button 
          className={`nav-item ${currentPage === 'home' ? 'active' : ''}`}
          onClick={() => navigateToPage('home')}
        >
          🏠 Home
        </button>
        <button 
          className={`nav-item ${currentPage === 'attend-test' ? 'active' : ''}`}
          onClick={() => navigateToPage('attend-test')}
          disabled={questions.length === 0}
        >
          📝 Attend Test
        </button>
        <button 
          className={`nav-item ${currentPage === 'result' ? 'active' : ''}`}
          onClick={() => navigateToPage('result')}
          disabled={!submitted}
        >
          📊 Result
        </button>
        <button 
          className={`nav-item ${currentPage === 'profile' ? 'active' : ''}`}
          onClick={() => navigateToPage('profile')}
        >
          👤 Profile
        </button>
        <button 
          className={`nav-item ${currentPage === 'settings' ? 'active' : ''}`}
          onClick={() => navigateToPage('settings')}
        >
          ⚙️ Settings
        </button>
      </nav>
      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          🚪 Logout
        </button>
      </div>
    </div>
  )

  // Page components
  const LoginPage = () => {
    const [loginUsername, setLoginUsername] = useState<string>(authUsername)
    const [loginPassword, setLoginPassword] = useState<string>(authPassword)

    async function handleLoginSubmit(e?: React.FormEvent) {
      if (e) e.preventDefault()
      try {
        const existing = await getUser(loginUsername)
        if (!existing) {
          await upsertUser({ username: loginUsername, password: loginPassword })
        }
        localStorage.setItem('n2q_user', JSON.stringify({ username: loginUsername }))
        setAuthUsername(loginUsername)
        setAuthPassword(loginPassword)
        setIsLoggedIn(true)
        navigateToPage('home')
        const h = await getHistoryByUser(loginUsername)
        setHistory(h)
      } catch (e) {
        setError('Failed to save user locally')
      }
    }

    return (
    <div className="screen-center">
      <section className="card square">
        <h2>Login</h2>
        <div>
            <form onSubmit={handleLoginSubmit} style={{ display: 'grid', gap: 8 }}>
            <input
              type="text"
              placeholder="Username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
              style={{
                width: '100%', background: '#0f1631', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', padding: 12,
              }}
                autoComplete="username"
                autoFocus
                maxLength={128}
                inputMode="text"
            />
            <input
              type="password"
              placeholder="Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              style={{
                width: '100%', background: '#0f1631', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', padding: 12,
              }}
                autoComplete="current-password"
                maxLength={128}
            />
              <div className="actions actions-center">
                <button type="submit" disabled={!loginUsername || !loginPassword}>Login</button>
          </div>
            </form>
        </div>
      </section>
    </div>
  )
  }

  const HomePage = () => (
    <div className="screen-center">
      <section className="card square">
        <h2>Upload Notes</h2>
        <FileUpload accept={["application/pdf", ".pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]} onFilesSelected={handleFilesSelected} />
        {isExtracting && <p className="muted">Extracting text…</p>}
        {uploadOk && !isExtracting && <p className="ok">Upload successful!</p>}
        {error && <p className="error">{error}</p>}
        {uploadOk && !isExtracting && (
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            <div className="setting-item">
              <label>Number of Questions</label>
              <input
                type="number"
                min={1}
                max={50}
                value={desiredNumQuestions}
                onChange={(e) => setDesiredNumQuestions(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                style={{ width: 100, background: '#0f1631', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: 8 }}
              />
            </div>
            <div className="setting-item">
              <label>Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty((e.target.value as any) || 'medium')}
                style={{ background: '#0f1631', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: 8 }}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="actions actions-center" style={{ marginTop: 8 }}>
              <button onClick={handleGenerateQuiz} disabled={!canGenerate}>Generate Quiz</button>
            </div>
          </div>
        )}
      </section>
    </div>
  )

  const AttendTestPage = () => {
    const q = questions[currentQuestionIndex]
    const selectedIndex = q ? answers[q.id] : null
    return (
    <section className="card">
      <div className="page-header">
        <h2>Quiz</h2>
        <button className="back-btn" onClick={handleBack}>← Back</button>
      </div>
      {questions.length === 0 ? (
        <p className="muted">No quiz loaded. Go to Home to generate a quiz.</p>
      ) : !isTesting ? (
        <div className="start-test-section">
          <p>Ready to start your quiz?</p>
          <p className="muted">Total questions: {totalQuestions}</p>
          <button onClick={handleStartTest} className="start-test-btn">Start Test</button>
        </div>
      ) : (
        <>
            {q && (
              <div className="quiz-item">
                  <div className="quiz-q">
                  <strong>Q{currentQuestionIndex + 1}.</strong> {q.question}
                  </div>
                  <ul className="quiz-choices">
                    {q.choices.map((c, i) => {
                      const isSelected = selectedIndex === i
                      const isCorrect = submitted && i === q.answerIndex
                      const isWrong = submitted && isSelected && i !== q.answerIndex
                      return (
                        <li key={i}>
                          <label className={[
                            'choice',
                            isSelected ? 'selected' : '',
                            isCorrect ? 'is-correct' : '',
                            isWrong ? 'is-wrong' : '',
                          ].filter(Boolean).join(' ')}>
                            <input
                              type="radio"
                              name={q.id}
                              value={i}
                              disabled={submitted}
                              checked={isSelected === true}
                              onChange={() => handleSelect(q.id, i)}
                            />
                            <span>{c}</span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                  {submitted && selectedIndex == null && (
                    <small className="muted">No answer selected.</small>
                  )}
                </div>
            )}
            <div className="actions">
              <button onClick={() => setCurrentQuestionIndex(i => Math.max(0, i - 1))} disabled={currentQuestionIndex === 0}>Prev</button>
              {currentQuestionIndex < questions.length - 1 ? (
                <button onClick={() => setCurrentQuestionIndex(i => Math.min(questions.length - 1, i + 1))}>Next</button>
              ) : (
                <button onClick={handleSubmitTest} disabled={submitted}>Submit</button>
              )}
              <button onClick={handleExitTest}>Cancel</button>
          </div>
        </>
      )}
    </section>
  )
  }

  const ResultPage = () => (
    <section className="card">
      <div className="page-header">
        <h2>Quiz Results</h2>
        <button className="back-btn" onClick={handleBack}>← Back</button>
      </div>
      <div className="score-banner">
        <strong>
          {numCorrect === totalQuestions
            ? '🏆 Wow! Perfect score!'
            : numCorrect / Math.max(1, totalQuestions) >= 0.6
            ? '🎉 Great job!'
            : '💪 Nice try! Keep practicing!'}
        </strong>
        <div className="score-sub">Your score: <strong>{numCorrect} / {totalQuestions}</strong> ✨</div>
      </div>
      <div className="quiz-list">
        {questions.map((q, idx) => {
          const selectedIndex = answers[q.id]
          return (
            <div key={q.id} className="quiz-item">
              <div className="quiz-q">
                <strong>Q{idx + 1}.</strong> {q.question}
              </div>
              <ul className="quiz-choices">
                {q.choices.map((c, i) => {
                  const isSelected = selectedIndex === i
                  const isCorrect = i === q.answerIndex
                  const isWrong = isSelected && i !== q.answerIndex
                  return (
                    <li key={i}>
                      <label className={[
                        'choice',
                        isSelected ? 'selected' : '',
                        isCorrect ? 'is-correct' : '',
                        isWrong ? 'is-wrong' : '',
                      ].filter(Boolean).join(' ')}>
                        <input
                          type="radio"
                          name={q.id}
                          value={i}
                          disabled={true}
                          checked={isSelected === true}
                        />
                        <span>{c}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              {selectedIndex == null && (
                <small className="muted">No answer selected.</small>
              )}
            </div>
          )
        })}
      </div>
      <div className="actions">
        <button onClick={handleRetake}>Retake Quiz</button>
        <button onClick={handleDownloadTxt}>Download TXT</button>
        <button onClick={handleDownloadPdf}>Download PDF</button>
        <button onClick={() => {
          try {
            const { text } = buildReadableResults()
            const shareText = `My quiz results:\n\n${text}`
            if ((navigator as any).share) {
              (navigator as any).share({ title: 'My Quiz Results', text: shareText })
            } else if (navigator.clipboard) {
              navigator.clipboard.writeText(shareText)
              alert('Results copied to clipboard!')
            }
          } catch {
            // ignore
          }
        }}>Share</button>
      </div>
    </section>
  )

  const ProfilePage = () => (
    <section className="card">
      <div className="page-header">
        <h2>Profile</h2>
        <button className="back-btn" onClick={handleBack}>← Back</button>
      </div>
      <div className="profile-content">
        <h3>User Information</h3>
        <p><strong>Username:</strong> {authUsername}</p>
        <p><strong>Status:</strong> Active</p>
        <p><strong>Total Attempts:</strong> {history.length}</p>
        <h3>History</h3>
        {history.length === 0 ? (
          <p className="muted">No quiz history yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 8 }}>
            {history.map(h => (
              <li key={h.id} style={{
                margin: '8px 0', padding: '10px', border: '1px solid var(--border)', borderRadius: 10, background: '#0f1530'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{new Date(h.timestamp).toLocaleString()}</strong>
                    <div className="muted">Score: {h.score} / {h.totalQuestions}</div>
                  </div>
                  <button onClick={() => {
                    // Reconstruct full quiz with saved selections; support legacy entries
                    const selected: Record<string, number | null> = h.selectedAnswers || {}
                    const qs = (h.questionsSnapshot || []).map(q => ({
                      id: q.id,
                      question: q.question,
                      choices: q.choices && q.choices.length ? q.choices : ['Option A','Option B','Option C','Option D'],
                      answerIndex: q.answerIndex
                    }))
                    setAnswers(selected)
                    setSubmitted(true)
                    setQuestions(qs)
                    navigateToPage('result')
                  }}>View</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )

  const SettingsPage = () => (
    <section className="card">
      <div className="page-header">
        <h2>Settings</h2>
        <button className="back-btn" onClick={handleBack}>← Back</button>
      </div>
      <div className="settings-content">
        <h3>Application Settings</h3>
        <div className="setting-item">
          <label>Theme</label>
          <select style={{ background: '#0f1631', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: 8 }}>
            <option>Dark</option>
            <option>Light</option>
          </select>
        </div>
        <div className="setting-item">
          <label>Language</label>
          <select style={{ background: '#0f1631', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: 8 }}>
            <option>English</option>
            <option>Spanish</option>
            <option>French</option>
          </select>
        </div>
      </div>
    </section>
  )

  // Main render
  if (!isLoggedIn) {
    return (
      <div className="container">
        <div className="float-layer" aria-hidden>
          <div className="float-item" style={{ left: 40, top: 90 }}>
            📚
          </div>
          <div className="float-item" style={{ right: 60, top: 140 }}>
            🧠
          </div>
          <div className="float-item" style={{ left: 120, bottom: 120 }}>
            📝
          </div>
        </div>
        <header className="header">
          <h1>Notes2Quiz</h1>
          <p><strong>The Smart Way to Revise</strong></p>
        </header>
        <LoginPage />
        <footer className="footer">
          <span>Built with React + Vite. Client-side only.</span>
        </footer>
      </div>
    )
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <header className="header">
          <h1>Notes2Quiz</h1>
          <p><strong>The Smart Way to Revise</strong></p>
        </header>
        
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'attend-test' && <AttendTestPage />}
        {currentPage === 'result' && <ResultPage />}
        {currentPage === 'profile' && <ProfilePage />}
        {currentPage === 'settings' && <SettingsPage />}
        
        <footer className="footer">
          <span>Built with React + Vite. Client-side only.</span>
        </footer>
      </div>
    </div>
  )
}

export default App