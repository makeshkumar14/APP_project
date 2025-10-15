// Lightweight IndexedDB utility for users and quiz history

const DB_NAME = 'notes2quiz-db'
const DB_VERSION = 1
const STORE_USERS = 'users'
const STORE_HISTORY = 'history'

export type QuizHistoryItem = {
  id: string
  username: string
  timestamp: number
  score: number
  totalQuestions: number
  // Full snapshot to reconstruct later
  questionsSnapshot: { id: string; question: string; choices: string[]; answerIndex: number }[]
  // User's selected answers keyed by question id
  selectedAnswers: Record<string, number | null>
}

export type User = {
  username: string
  // Store hashed password in real apps; for demo purposes, plain text
  password: string
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_USERS)) {
        const users = db.createObjectStore(STORE_USERS, { keyPath: 'username' })
        users.createIndex('username', 'username', { unique: true })
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        const history = db.createObjectStore(STORE_HISTORY, { keyPath: 'id' })
        history.createIndex('by_username', 'username', { unique: false })
        history.createIndex('by_timestamp', 'timestamp', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T = unknown>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => void): Promise<T> {
  return openDb().then(db => new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode)
    const s = transaction.objectStore(store)
    let result: any
    transaction.oncomplete = () => resolve(result as T)
    transaction.onerror = () => reject(transaction.error)
    fn(new Proxy(s, {
      get(target, prop, receiver) {
        const value: any = Reflect.get(target, prop, receiver)
        if (typeof value === 'function') {
          return (...args: any[]) => {
            const req: IDBRequest = value.apply(target, args)
            req.onsuccess = () => { result = req.result }
            req.onerror = () => { /* handled by transaction.onerror */ }
            return req
          }
        }
        return value
      }
    }) as IDBObjectStore)
  }))
}

export async function getUser(username: string): Promise<User | undefined> {
  return tx<User | undefined>(STORE_USERS, 'readonly', (s) => { (s.get as any)(username) })
}

export async function upsertUser(user: User): Promise<void> {
  await tx<void>(STORE_USERS, 'readwrite', (s) => { (s.put as any)(user) })
}

export async function addHistory(item: QuizHistoryItem): Promise<void> {
  await tx<void>(STORE_HISTORY, 'readwrite', (s) => { (s.add as any)(item) })
}

export async function getHistoryByUser(username: string): Promise<QuizHistoryItem[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_HISTORY, 'readonly')
    const store = transaction.objectStore(STORE_HISTORY)
    const idx = store.index('by_username')
    const range = IDBKeyRange.only(username)
    const results: QuizHistoryItem[] = []
    const req = idx.openCursor(range, 'prev')
    req.onsuccess = () => {
      const cursor = req.result
      if (cursor) {
        results.push(cursor.value as QuizHistoryItem)
        cursor.continue()
      }
    }
    transaction.oncomplete = () => resolve(results)
    transaction.onerror = () => reject(transaction.error)
  })
}



