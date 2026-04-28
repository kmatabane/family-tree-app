/**
 * Migrates data from local/db.json into DynamoDB.
 * Uses PutItem with condition so existing items are never overwritten.
 * Safe to re-run; already-migrated records are skipped with a notice.
 *
 * Usage:
 *   node scripts/migrate-to-dynamo.js [--db-path ./local/db.json]
 *
 * Env vars: same as setup-dynamo.js
 */
import 'dotenv/config'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb'

// ── Config ────────────────────────────────────────────────────────────────────

const REGION   = process.env.AWS_REGION   || 'us-east-1'
const ENDPOINT = process.env.DYNAMODB_ENDPOINT

const MEMBERS_TABLE       = process.env.DYNAMODB_MEMBERS_TABLE       || 'family-tree-members'
const RELATIONSHIPS_TABLE = process.env.DYNAMODB_RELATIONSHIPS_TABLE || 'family-tree-relationships'

// Allow --db-path flag
const pathFlag = process.argv.indexOf('--db-path')
const DB_FILE  = pathFlag !== -1
  ? resolve(process.argv[pathFlag + 1])
  : resolve(new URL('.', import.meta.url).pathname, '../local/db.json')

// ── DynamoDB client ───────────────────────────────────────────────────────────

const config = { region: REGION }
if (ENDPOINT) config.endpoint = ENDPOINT

const doc = DynamoDBDocumentClient.from(new DynamoDBClient(config), {
  marshallOptions: { removeUndefinedValues: true },
})

// ── Helpers ───────────────────────────────────────────────────────────────────

async function putIfAbsent(tableName, item) {
  try {
    await doc.send(new PutCommand({
      TableName: tableName,
      Item: item,
      // Skip if an item with this id already exists
      ConditionExpression: 'attribute_not_exists(id)',
    }))
    return 'written'
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') return 'skipped'
    throw err
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

console.log(`\nMigrating ${DB_FILE}  →  DynamoDB [${REGION}${ENDPOINT ? ` ${ENDPOINT}` : ''}]\n`)

const db = JSON.parse(readFileSync(DB_FILE, 'utf8'))

// Normalise empty-string dates to null before writing
function clean(obj) {
  const out = { ...obj }
  for (const [k, v] of Object.entries(out)) {
    if (v === '' || v === undefined) out[k] = null
  }
  // DynamoDB rejects null values — remove them entirely
  for (const [k, v] of Object.entries(out)) {
    if (v === null) delete out[k]
  }
  return out
}

let mWritten = 0, mSkipped = 0
console.log('Members:')
for (const member of Object.values(db.members)) {
  const result = await putIfAbsent(MEMBERS_TABLE, clean(member))
  console.log(`  ${result === 'written' ? '✓' : '–'}  ${member.firstName} ${member.lastName} (${member.id})  [${result}]`)
  result === 'written' ? mWritten++ : mSkipped++
}

let rWritten = 0, rSkipped = 0
console.log('\nRelationships:')
for (const rel of Object.values(db.relationships)) {
  const result = await putIfAbsent(RELATIONSHIPS_TABLE, clean(rel))
  console.log(`  ${result === 'written' ? '✓' : '–'}  ${rel.id}  ${rel.fromId} → ${rel.toId}  [${rel.type}]  [${result}]`)
  result === 'written' ? rWritten++ : rSkipped++
}

console.log(`
Summary
  Members       ${mWritten} written, ${mSkipped} skipped
  Relationships ${rWritten} written, ${rSkipped} skipped
`)
