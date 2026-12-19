import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Clients may not read profiles.phone, so a query that returns it (or every column) fails at runtime.
function unsafeProfileReads(source) {
  const unsafe = []
  for (const [, chain] of source.matchAll(/\.from\(\s*['"]profiles['"]\s*\)([\s\S]*?)(?=\bawait\b|\.from\(|$)/g)) {
    for (const [call, columns] of chain.matchAll(/\.select\(\s*(?:['"`]([^'"`]*)['"`])?/g)) {
      if (!columns || /\*|\bphone\b/.test(columns)) unsafe.push(call)
    }
  }
  for (const [embed, columns] of source.matchAll(/\bprofiles(?:!\w+)?\(([^)]*)\)/g)) {
    if (/\*|\bphone\b/.test(columns)) unsafe.push(embed)
  }
  return unsafe
}

test('the check recognises every kind of query that would expose phone', () => {
  for (const bad of [
    `supabase.from('profiles').select('*').eq('id', id)`,
    `supabase\n  .from('profiles')\n  .update(payload)\n  .eq('id', id)\n  .select()\n  .single()`,
    `supabase.from('profiles').select('id, phone')`,
    `supabase.from('applications').select('id, applicant:profiles(id, phone)')`,
    `supabase.from('project_chat_messages').select('id, sender:profiles!sender_id(*)')`,
  ]) assert.equal(unsafeProfileReads(bad).length, 1, bad)
  assert.deepEqual(unsafeProfileReads(`supabase.from('profiles').select('id, name').eq('id', id)`), [])
})

test('no source query reads phone or all columns from profiles', () => {
  const src = fileURLToPath(new URL('../', import.meta.url))
  const files = readdirSync(src, { recursive: true }).filter(file => /\.jsx?$/.test(file) && !/\.test\.js$/.test(file))
  assert.ok(files.length > 50)
  for (const file of files) {
    assert.deepEqual(unsafeProfileReads(readFileSync(resolve(src, file), 'utf8')), [], file)
  }
})
