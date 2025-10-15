import { QuizQuestion } from '../types'

export type GenerateOptions = {
  numQuestions?: number
  difficulty?: 'easy' | 'medium' | 'hard'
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

function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

function mostSalientKeyword(words: string[]): string | null {
  if (words.length === 0) return null
  // Prefer longer words; break ties alphabetically for stability
  return words.slice().sort((a, b) => (b.length - a.length) || a.localeCompare(b))[0] || null
}

function createClozeFromSentence(sentence: string, fallbackDistractors: string[]): QuizQuestion | null {
  const keywords = extractKeywords(sentence)
  const keyword = mostSalientKeyword(keywords)
  if (!keyword) return null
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

function createFactQuestion(sentence: string, vocabularyPool: string[]): QuizQuestion | null {
  // Build perturbed variants by swapping one salient keyword with another from the pool
  const keywords = extractKeywords(sentence)
  const salient = mostSalientKeyword(keywords)
  if (!salient) return null
  const distractorTerms = pickRandom(vocabularyPool.filter((w) => w !== salient), 3)
  const makeVariant = (term: string) => sentence.replace(new RegExp(salient, 'ig'), term)
  const distractorSentences = distractorTerms.map(makeVariant)
  const choices = [...distractorSentences, sentence]
  const answerIndex = choices.length - 1
  const shuffled = pickRandom(choices, choices.length)
  const newAnswerIndex = shuffled.findIndex((c) => c === sentence)
  return {
    id: crypto.randomUUID(),
    question: 'Which statement is most accurate according to the notes?',
    choices: shuffled,
    answerIndex: newAnswerIndex,
  }
}

function createTermFitQuestion(vocabularyPool: string[]): QuizQuestion | null {
  if (vocabularyPool.length < 4) return null
  const term = pickRandom(vocabularyPool, 1)[0]
  const distractors = pickRandom(vocabularyPool.filter((w) => w !== term), 3)
  const choices = [...distractors, term]
  const shuffled = pickRandom(choices, choices.length)
  const answerIndex = shuffled.findIndex((c) => c === term)
  return {
    id: crypto.randomUUID(),
    question: 'Which term best fits the topic discussed?',
    choices: shuffled,
    answerIndex,
  }
}

export function generateQuiz(text: string, options: GenerateOptions = {}): QuizQuestion[] {
  const { numQuestions = 8, difficulty = 'medium' } = options
  const sentences = splitIntoSentences(text)
  const allKeywords = sentences.flatMap(extractKeywords)
  const uniqueKeywords = Array.from(new Set(allKeywords))

  const questions: QuizQuestion[] = []
  const usedQuestions = new Set<string>()

  // Weight sentences by difficulty: easy favors shorter, hard favors longer/denser
  const scoredSentences = sentences.map(s => ({ s, score: s.length }))
  scoredSentences.sort((a, b) => a.score - b.score)
  const easyBucket = scoredSentences.slice(0, Math.ceil(scoredSentences.length * 0.34)).map(x => x.s)
  const mediumBucket = scoredSentences.slice(Math.ceil(scoredSentences.length * 0.34), Math.ceil(scoredSentences.length * 0.67)).map(x => x.s)
  const hardBucket = scoredSentences.slice(Math.ceil(scoredSentences.length * 0.67)).map(x => x.s)
  const source = difficulty === 'easy' ? easyBucket : difficulty === 'hard' ? hardBucket : mediumBucket.length ? mediumBucket : sentences

  // 1) Cloze questions from sentences
  for (const sentence of source) {
    if (questions.length >= numQuestions) break
    const q = createClozeFromSentence(sentence, uniqueKeywords)
    if (q && !usedQuestions.has(q.question)) {
      usedQuestions.add(q.question)
      questions.push(q)
    }
  }

  // 2) Fact-based statement MCQs
  for (const sentence of source) {
    if (questions.length >= numQuestions) break
    const q = createFactQuestion(sentence, uniqueKeywords)
    if (q && !usedQuestions.has(q.question + '|' + q.choices.join('||'))) {
      usedQuestions.add(q.question + '|' + q.choices.join('||'))
      questions.push(q)
    }
  }

  // 3) Term-fit questions until we reach desired count
  while (questions.length < numQuestions) {
    const q = createTermFitQuestion(uniqueKeywords)
    if (!q) break
    const key = q.question + '|' + q.choices.join('||')
    if (!usedQuestions.has(key)) {
      usedQuestions.add(key)
      questions.push(q)
    }
  }

  return questions
}



