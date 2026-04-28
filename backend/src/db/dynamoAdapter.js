import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  UpdateCommand,
  ScanCommand,
  BatchWriteCommand,
} from '@aws-sdk/lib-dynamodb'
import { v4 as uuidv4 } from 'uuid'

const MEMBERS_TABLE       = process.env.DYNAMODB_MEMBERS_TABLE       || 'family-tree-members'
const RELATIONSHIPS_TABLE = process.env.DYNAMODB_RELATIONSHIPS_TABLE || 'family-tree-relationships'
const REGION              = process.env.AWS_REGION                   || 'us-east-1'

function makeDocClient() {
  const config = { region: REGION }
  // Allow pointing at DynamoDB Local or any other endpoint override
  if (process.env.DYNAMODB_ENDPOINT) config.endpoint = process.env.DYNAMODB_ENDPOINT
  const raw = new DynamoDBClient(config)
  return DynamoDBDocumentClient.from(raw, {
    marshallOptions:   { removeUndefinedValues: true },
    unmarshallOptions: { wrapNumbers: false },
  })
}

export function createDynamoAdapter() {
  const client = makeDocClient()

  return {
    // ── Members ──────────────────────────────────────────────────────────────

    async listMembers() {
      const { Items } = await client.send(new ScanCommand({ TableName: MEMBERS_TABLE }))
      return Items ?? []
    },

    async getMember(id) {
      const { Item } = await client.send(new GetCommand({ TableName: MEMBERS_TABLE, Key: { id } }))
      return Item ?? null
    },

    async createMember(data) {
      const member = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      await client.send(new PutCommand({ TableName: MEMBERS_TABLE, Item: member }))
      return member
    },

    async updateMember(id, data) {
      const patch = { ...data, updatedAt: new Date().toISOString() }
      const keys  = Object.keys(patch)
      const exprParts = keys.map((k) => `#${k} = :${k}`)
      const names     = Object.fromEntries(keys.map((k) => [`#${k}`, k]))
      const values    = Object.fromEntries(keys.map((k) => [`:${k}`, patch[k]]))

      try {
        const { Attributes } = await client.send(new UpdateCommand({
          TableName: MEMBERS_TABLE,
          Key: { id },
          // Fail if the item doesn't exist — matches local adapter behaviour
          ConditionExpression: 'attribute_exists(id)',
          UpdateExpression: `SET ${exprParts.join(', ')}`,
          ExpressionAttributeNames:  names,
          ExpressionAttributeValues: values,
          ReturnValues: 'ALL_NEW',
        }))
        return Attributes ?? null
      } catch (err) {
        if (err.name === 'ConditionalCheckFailedException') return null
        throw err
      }
    },

    async deleteMember(id) {
      // ReturnValues: ALL_OLD lets us detect whether the item actually existed
      const { Attributes } = await client.send(new DeleteCommand({
        TableName: MEMBERS_TABLE,
        Key: { id },
        ReturnValues: 'ALL_OLD',
      }))
      if (!Attributes) return false   // item wasn't there

      // Cascade: remove all relationships that reference this member
      const { Items: rels = [] } = await client.send(new ScanCommand({
        TableName: RELATIONSHIPS_TABLE,
        FilterExpression: 'fromId = :id OR toId = :id',
        ExpressionAttributeValues: { ':id': id },
      }))

      // BatchWriteItem is capped at 25 requests per call
      for (let i = 0; i < rels.length; i += 25) {
        await client.send(new BatchWriteCommand({
          RequestItems: {
            [RELATIONSHIPS_TABLE]: rels.slice(i, i + 25).map((r) => ({
              DeleteRequest: { Key: { id: r.id } },
            })),
          },
        }))
      }

      return true
    },

    // ── Relationships ─────────────────────────────────────────────────────────

    async listRelationships() {
      const { Items } = await client.send(new ScanCommand({ TableName: RELATIONSHIPS_TABLE }))
      return Items ?? []
    },

    async getRelationship(id) {
      const { Item } = await client.send(new GetCommand({ TableName: RELATIONSHIPS_TABLE, Key: { id } }))
      return Item ?? null
    },

    async createRelationship(data) {
      const rel = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      await client.send(new PutCommand({ TableName: RELATIONSHIPS_TABLE, Item: rel }))
      return rel
    },

    async deleteRelationship(id) {
      const { Attributes } = await client.send(new DeleteCommand({
        TableName: RELATIONSHIPS_TABLE,
        Key: { id },
        ReturnValues: 'ALL_OLD',
      }))
      return Boolean(Attributes)
    },
  }
}
