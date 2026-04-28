/**
 * Creates the DynamoDB tables for the family tree app if they don't already exist.
 * Safe to run multiple times (idempotent).
 *
 * Usage:
 *   node scripts/setup-dynamo.js
 *
 * Env vars (optional — falls back to defaults):
 *   AWS_REGION, DYNAMODB_ENDPOINT,
 *   DYNAMODB_MEMBERS_TABLE, DYNAMODB_RELATIONSHIPS_TABLE
 */
import 'dotenv/config'
import {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb'

const REGION   = process.env.AWS_REGION   || 'us-east-1'
const ENDPOINT = process.env.DYNAMODB_ENDPOINT

const MEMBERS_TABLE       = process.env.DYNAMODB_MEMBERS_TABLE       || 'family-tree-members'
const RELATIONSHIPS_TABLE = process.env.DYNAMODB_RELATIONSHIPS_TABLE || 'family-tree-relationships'

const config = { region: REGION }
if (ENDPOINT) config.endpoint = ENDPOINT

const client = new DynamoDBClient(config)

const TABLE_DEF = {
  BillingMode: 'PAY_PER_REQUEST',
  AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
  KeySchema:            [{ AttributeName: 'id', KeyType: 'HASH'  }],
}

async function tableExists(name) {
  try {
    await client.send(new DescribeTableCommand({ TableName: name }))
    return true
  } catch (err) {
    if (err.name === 'ResourceNotFoundException') return false
    throw err
  }
}

async function createTable(name) {
  if (await tableExists(name)) {
    console.log(`  ✓  ${name}  (already exists)`)
    return
  }
  console.log(`  ⟳  ${name}  creating…`)
  await client.send(new CreateTableCommand({ ...TABLE_DEF, TableName: name }))
  await waitUntilTableExists({ client, maxWaitTime: 60 }, { TableName: name })
  console.log(`  ✓  ${name}  created`)
}

console.log(`\nSetting up DynamoDB tables  [region: ${REGION}${ENDPOINT ? `  endpoint: ${ENDPOINT}` : ''}]\n`)
await createTable(MEMBERS_TABLE)
await createTable(RELATIONSHIPS_TABLE)
console.log('\nDone.\n')
