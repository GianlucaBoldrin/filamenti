// GitHub come archivio: un file JSON in un repository privato, un commit per azione.
import { parseDoc, type Doc } from './model'

export interface Config { owner: string; repo: string; token: string }
const FILE = 'filamenti.json'

export class ConflictError extends Error {}

const url = (c: Config, path = '') => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${path}`
const headers = (c: Config, accept = 'application/vnd.github+json') => ({
  Authorization: `Bearer ${c.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28',
})

function explain(status: number): string {
  if (status === 401) return 'Token non valido o scaduto. Creane uno nuovo e incollalo nelle impostazioni.'
  if (status === 403) return 'Il token non può scrivere: serve il permesso “Contents: Read and write”.'
  if (status === 404) return 'Repository non trovato: controlla il nome e che il token possa accedervi.'
  return `GitHub ha risposto con errore ${status}. Riprova tra poco.`
}

export async function check(c: Config): Promise<{ private: boolean }> {
  const res = await fetch(url(c), { headers: headers(c), cache: 'no-store' })
  if (!res.ok) throw new Error(explain(res.status))
  return { private: (await res.json()).private }
}

export async function load(c: Config): Promise<{ doc: Doc | null; sha?: string }> {
  const res = await fetch(url(c, `/contents/${FILE}`), { headers: headers(c), cache: 'no-store' })
  if (res.status === 404) {
    await check(c) // distingue "file non ancora creato" da "repository sbagliato"
    return { doc: null }
  }
  if (!res.ok) throw new Error(explain(res.status))
  const j = await res.json()
  if (j.encoding === 'base64') {
    const bytes = Uint8Array.from(atob(j.content.replace(/\n/g, '')), (ch) => ch.charCodeAt(0))
    return { doc: parseDoc(new TextDecoder().decode(bytes)), sha: j.sha }
  }
  // Oltre 1 MB l'API non include il contenuto: va chiesto a parte, per quella precisa versione.
  const raw = await fetch(url(c, `/git/blobs/${j.sha}`), { headers: headers(c, 'application/vnd.github.raw+json'), cache: 'no-store' })
  if (!raw.ok) throw new Error(explain(raw.status))
  return { doc: parseDoc(await raw.text()), sha: j.sha }
}

export async function save(c: Config, doc: Doc, sha: string | undefined, message: string): Promise<void> {
  let bin = ''
  for (const b of new TextEncoder().encode(JSON.stringify(doc, null, 1))) bin += String.fromCharCode(b)
  const res = await fetch(url(c, `/contents/${FILE}`), {
    method: 'PUT',
    headers: { ...headers(c), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: btoa(bin), sha }),
  })
  if (res.status === 409 || res.status === 422) throw new ConflictError()
  if (!res.ok) throw new Error(explain(res.status))
}
