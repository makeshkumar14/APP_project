import { QuizQuestion } from '../App'

export type ApiGenerateParams = {
  text: string
  numQuestions?: number
}

export async function fetchQuizFromApi(params: ApiGenerateParams): Promise<QuizQuestion[]> {
  const { text, numQuestions = 8 } = params
  const endpoint = (import.meta as any).env?.VITE_QUIZ_API_URL || ''
  if (!endpoint) {
    throw new Error('QUIZ API URL not configured')
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, numQuestions }),
  })
  if (!res.ok) {
    throw new Error(`API error ${res.status}`)
  }
  const data = await res.json()
  // Expecting data.questions: { id, question, choices, answerIndex }[]
  if (!data || !Array.isArray(data.questions)) {
    throw new Error('Malformed API response')
  }
  return data.questions as QuizQuestion[]
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function shuffleQuiz(questions: QuizQuestion[]): QuizQuestion[] {
  return shuffleArray(questions).map((q) => {
    const indices = q.choices.map((_, i) => i)
    const shuffledIndices = shuffleArray(indices)
    const newChoices = shuffledIndices.map((i) => q.choices[i])
    const newAnswerIndex = shuffledIndices.indexOf(q.answerIndex)
    return { ...q, choices: newChoices, answerIndex: newAnswerIndex }
  })
}



