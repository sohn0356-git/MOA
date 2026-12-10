import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { koreanDate, requestPath, resolveRecoveryDate } from './resolve-daily-verse-recovery.mjs'

const a = 'a'.repeat(40)
const b = 'b'.repeat(40)
const now = new Date('2026-12-10T18:35:00Z')
const event = { ref: 'refs/heads/main', before: a, after: b }
const request = { date: '2026-12-11' }
const reads = []
const readWith = (change, content = request) => args => {
  reads.push(args)
  if (args[0] === 'diff') return change
  if (args[0] === 'show') return JSON.stringify(content)
  assert.fail('Unexpected git command')
}
const resolve = ({ eventName = 'push', payload = event, readGit = readWith(`A\t${requestPath}`), date = now } = {}) =>
  resolveRecoveryDate({ eventName, event: payload, now: date, readGit })

assert.equal(koreanDate(new Date('2026-12-10T14:59:59Z')), '2026-12-10')
assert.equal(koreanDate(new Date('2026-12-10T15:00:00Z')), '2026-12-11')
assert.equal(resolve(), '2026-12-11')
assert.deepEqual(reads, [
  ['diff', '--name-status', '--no-renames', a, b, '--', requestPath],
  ['show', `${b}:${requestPath}`],
])
assert.equal(resolve({ readGit: readWith(`M\t${requestPath}`) }), '2026-12-11')
assert.equal(resolve({ readGit: readWith('') }), '', 'unrelated code push does not replay a prior request')
assert.throws(() => resolve({ readGit: readWith(`D\t${requestPath}`) }), /Unexpected daily scripture recovery request change/)
assert.equal(resolve({ eventName: 'schedule', payload: {} }), '', 'normal schedule keeps its existing behavior')
assert.equal(resolve({ eventName: 'workflow_dispatch', payload: {} }), '', 'manual dispatch keeps its existing behavior')
assert.equal(resolve({ payload: { ...event, ref: 'refs/heads/test' } }), '')
assert.throws(() => resolve({ payload: { ...event, before: '--output=/tmp/x' } }), /Invalid recovery push/)
assert.throws(() => resolve({ date: new Date('2026-12-11T15:00:00Z') }), /current KST date/)
for (const invalid of [{ date: '2026-12-10' }, { date: '2026-12-12' }, { date: 'bad-date' }, { date: '2026-12-11', extra: true }, null]) {
  assert.throws(() => resolve({ readGit: readWith(`A\t${requestPath}`, invalid) }), /current KST date/)
}

const updater = readFileSync(new URL('../.github/workflows/daily-verse.yml', import.meta.url), 'utf8')
const pages = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8')
assert.ok(updater.includes(`- '${requestPath}'`))
assert.ok(updater.includes('RECOVERY_UPDATE_DATE:'))
assert.ok(updater.includes('Cancel recovery: the Korean date has changed.'))
assert.ok(updater.indexOf('id: recovery-request') < updater.indexOf('name: Update Firebase verse'))
assert.ok(pages.includes(`paths-ignore:\n      - '${requestPath}'`))
assert.ok(pages.includes('workflows: [Update Daily Meditation Verse]'))
console.log('Independent recovery: main push, same KST date, invalid/stale requests, no replay, and Pages routing passed.')
