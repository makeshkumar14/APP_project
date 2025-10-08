import { QuizQuestion } from '../App'

export type GenerateOptions = {
  numQuestions?: number
}

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
}

function extractKeywords(sentence: string): string[] {
  const stop = new Set([
    'the','a','an','and','or','but','if','then','else','when','where','how','what','why','to','of','in','on','for','with','by','as','at','from','that','this','these','those','is','are','was','were','be','been','being','it','its','their','there','we','you','they','he','she','i'
  ])
  return sentence
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(' ')
    .filter((w) => w.length > 3 && !stop.has(w))
}

function rankKeywords(sentences: string[]): string[] {
  const freq = new Map<string, number>()
  for (const s of sentences) {
    for (const w of extractKeywords(s)) {
      const scoreBoost = Math.min(12, w.length)
      freq.set(w, (freq.get(w) || 0) + 1 * scoreBoost)
    }
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
}

function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

function createMCQFromSentence(sentence: string, fallbackDistractors: string[]): QuizQuestion | null {
  const keywords = extractKeywords(sentence)
  if (keywords.length === 0) return null
  const keyword = keywords.sort((a, b) => a.length - b.length)[keywords.length - 1]
  const blanked = sentence.replace(new RegExp(keyword, 'i'), '____')
  const distractors = pickRandom(fallbackDistractors.filter((w) => w !== keyword), 3)
  const choices = [...distractors, keyword]
  const answerIndex = Math.floor(Math.random() * choices.length)
  ;[choices[answerIndex], choices[choices.length - 1]] = [choices[choices.length - 1], choices[answerIndex]]
  return {
    id: crypto.randomUUID(),
    question: `Fill in the blank: ${blanked}`,
    choices,
    answerIndex: choices.findIndex((c) => c === keyword),
  }
}

function createDefinitionMCQ(term: string, pool: string[]): QuizQuestion {
  const distractors = pickRandom(pool.filter((w) => w !== term), 3)
  const choices = [...distractors, term]
  const answerIndex = Math.floor(Math.random() * choices.length)
  ;[choices[answerIndex], choices[choices.length - 1]] = [choices[choices.length - 1], choices[answerIndex]]
  return {
    id: crypto.randomUUID(),
    question: `Which term best matches the main topic discussed?`,
    choices,
    answerIndex: choices.findIndex((c) => c === term),
  }
}

export function generateQuiz(
  text: string,
  options: GenerateOptions = {}
): QuizQuestion[] {
  const numQuestions = options.numQuestions ?? 10
  const sentences = splitIntoSentences(text)
  const uniqueKeywords = rankKeywords(sentences)
  const questions: QuizQuestion[] = []
  const usedQuestionTexts = new Set<string>()

  // Prefer definition-style questions from top keywords
  const topTerms = uniqueKeywords.slice(0, Math.max(numQuestions, 20))
  for (const term of topTerms) {
    if (questions.length >= numQuestions) break
    const q = createDefinitionMCQ(term, topTerms)
    if (!usedQuestionTexts.has(q.question + '|' + q.choices.join('|'))) {
      usedQuestionTexts.add(q.question + '|' + q.choices.join('|'))
      questions.push(q)
    }
  }

  // If insufficient questions, synthesize simple definition questions
  while (questions.length < numQuestions && uniqueKeywords.length > 0) {
    const term = uniqueKeywords[questions.length % uniqueKeywords.length]
    const distractors = pickRandom(uniqueKeywords.filter((w) => w !== term), 3)
    const choices = [...distractors, term]
    const answerIndex = choices.indexOf(term)
    const q = {
      id: crypto.randomUUID(),
      question: `Which term best fits the topic discussed?`,
      choices,
      answerIndex,
    }
    const key = q.question + '|' + q.choices.join('|')
    if (!usedQuestionTexts.has(key)) {
      usedQuestionTexts.add(key)
      questions.push(q)
    }
  }

  // Add a few sentence-based MCQs for variety if room remains beyond numQuestions
  for (const sentence of sentences) {
    if (questions.length >= Math.max(numQuestions, 10)) break
    const q = createMCQFromSentence(sentence, uniqueKeywords)
    if (q) {
      const key = q.question + '|' + q.choices.join('|')
      if (!usedQuestionTexts.has(key)) {
        usedQuestionTexts.add(key)
        questions.push(q)
      }
    }
  }

  return questions
}