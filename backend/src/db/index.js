/**
 * Database abstraction layer.
 * Returns a local JSON-file adapter (USE_LOCAL_DB=true) or
 * a DynamoDB adapter for production.
 */
import { createLocalAdapter } from './localAdapter.js'
import { createDynamoAdapter } from './dynamoAdapter.js'

let _db

export function getDb() {
  if (!_db) {
    _db =
      process.env.USE_LOCAL_DB === 'true'
        ? createLocalAdapter(process.env.LOCAL_DB_PATH || './local/db.json')
        : createDynamoAdapter()
  }
  return _db
}
