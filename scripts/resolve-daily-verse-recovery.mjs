import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const requestPath = '.github/moa-scripture-recovery/request.json'
const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

export function koreanDate(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now)
}

export function resolveRecoveryDate({ eventName, event, now = new Date(), readGit = git }) {
  if (eventName !== 'push' || event.ref !== 'refs/heads/main') return ''
  const { before, after } = event
  if (![before, after].every(sha => typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha) && !/^0+$/.test(sha))) {
    throw new Error('Invalid recovery push revisions.')
  }
  const changed = readGit(['diff', '--name-status', '--no-renames', before, after, '--', requestPath])
  if (!changed) return ''
  if (![`A\t${requestPath}`, `M\t${requestPath}`].includes(changed)) {
    throw new Error('Unexpected daily scripture recovery request change.')
  }
  const request = JSON.parse(readGit(['show', `${after}:${requestPath}`]))
  if (!request || typeof request !== 'object' || Array.isArray(request) ||
      Object.keys(request).length !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(request.date ?? '') ||
      request.date !== koreanDate(now)) {
    throw new Error('Daily scripture recovery request must specify only the current KST date.')
  }
  return request.date
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const today = process.argv.includes('--today')
  if (today) {
    console.log(koreanDate())
  } else {
    const { GITHUB_EVENT_NAME, GITHUB_EVENT_PATH, GITHUB_OUTPUT } = process.env
    const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8'))
    const date = resolveRecoveryDate({ eventName: GITHUB_EVENT_NAME, event })
    if (date) console.log(`Accepted daily scripture recovery request for ${date} KST.`)
    appendFileSync(GITHUB_OUTPUT, `date=${date}\n`)
  }
}
