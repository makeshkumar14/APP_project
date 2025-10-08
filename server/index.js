import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { z } from 'zod'

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

// Types aligned with frontend
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

function extractKeywords(text) {
  const stop = new Set([
    'the','a','an','and','or','but','if','then','else','when','where','how','what','why','to','of','in','on','for','with','by','as','at','from','that','this','these','those','is','are','was','were','be','been','being','it','its','their','there','we','you','they','he','she','i'
  ])
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stop.has(w))
}

function rankKeywords(text) {
  const freq = new Map()
  for (const w of extractKeywords(text)) {
    const scoreBoost = Math.min(12, w.length)
    freq.set(w, (freq.get(w) || 0) + scoreBoost)
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
}

function localGenerate(text, numQuestions) {
  const terms = rankKeywords(text)
  const top = terms.slice(0, Math.max(numQuestions, 20))
  const questions = []
  const used = new Set()
  for (const term of top) {
    if (questions.length >= numQuestions) break
    const distractors = shuffle(top.filter((t) => t !== term)).slice(0, 3)
    const choices = shuffle([...distractors, term])
    const answerIndex = choices.indexOf(term)
    const q = {
      id: crypto.randomUUID(),
      question: 'Which term best matches the main topic discussed?',
      choices,
      answerIndex,
    }
    const key = q.question + '|' + q.choices.join('|')
    if (!used.has(key)) { used.add(key); questions.push(q) }
  }
  // Backfill simple sentence cloze if necessary
  if (questions.length < numQuestions) {
    const sentences = text
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20)
    for (const s of sentences) {
      if (questions.length >= numQuestions) break
      const kws = extractKeywords(s)
      if (kws.length === 0) continue
      const keyword = kws.sort((a, b) => a.length - b.length).at(-1)
      const blanked = s.replace(new RegExp(keyword, 'i'), '____')
      const distractors = shuffle(terms.filter((t) => t !== keyword)).slice(0, 3)
      const choices = shuffle([...distractors, keyword])
      const answerIndex = choices.indexOf(keyword)
      const q = {
        id: crypto.randomUUID(),
        question: `Fill in the blank: ${blanked}`,
        choices,
        answerIndex,
      }
      const key = q.question + '|' + q.choices.join('|')
      if (!used.has(key)) { used.add(key); questions.push(q) }
    }
  }
  return questions
}

async function openaiGenerate(text, numQuestions) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  try {
    const { OpenAI } = await import('openai')
    const client = new OpenAI({ apiKey })
    const prompt = `Generate ${numQuestions} diverse multiple-choice questions with four choices each based strictly on the following text. Provide JSON array of objects with fields id (uuid v4), question, choices (array of 4 strings), answerIndex (0-3). Ensure choices are plausible and only one is correct. Text:\n\n${text}`
    const resp = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    })
    const content = resp.choices?.[0]?.message?.content || '[]'
    const parsed = JSON.parse(content)
    if (Array.isArray(parsed)) return parsed
    return null
  } catch (e) {
    console.error('OpenAI generation failed:', e.message)
    return null
  }
}

const RequestSchema = z.object({
  text: z.string().min(40),
  numQuestions: z.number().int().min(1).max(50).optional(),
})

app.post('/api/generate-quiz', async (req, res) => {
  const parse = RequestSchema.safeParse(req.body)
  if (!parse.success) {
    return res.status(400).json({ error: 'Invalid request', details: parse.error.flatten() })
  }
  const { text, numQuestions = 10 } = parse.data
  let questions = await openaiGenerate(text, numQuestions)
  if (!questions) {
    questions = localGenerate(text, numQuestions)
  }
  return res.json({ questions })
})

const port = Number(process.env.PORT || 5050)
app.listen(port, () => {
  console.log(`Quiz backend listening on http://localhost:${port}`)
})


