/**
 * DynamoDB adapter — implements the same interface as localAdapter.
 * Populated fully in step 9.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, DeleteCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import { v4 as uuidv4 } from 'uuid'

const MEMBERS_TABLE = process.env.DYNAMODB_MEMBERS_TABLE || 'family-tree-members'
const RELATIONSHIPS_TABLE = process.env.DYNAMODB_RELATIONSHIPS_TABLE || 'family-tree-relationships'

function getClient() {
  const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' })
  return DynamoDBDocumentClient.from(client)
}

export function createDynamoAdapter() {
  const client = getClient()

  return {
    async listMembers() {
      const { Items } = await client.send(new ScanCommand({ TableName: MEMBERS_TABLE }))
      return Items || []
    },

    async getMember(id) {
      const { Item } = await client.send(new GetCommand({ TableName: MEMBERS_TABLE, Key: { id } }))
      return Item || null
    },

    async createMember(data) {
      const member = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      await client.send(new PutCommand({ TableName: MEMBERS_TABLE, Item: member }))
      return member
    },

    async updateMember(id, data) {
      const updates = { ...data, updatedAt: new Date().toISOString() }
      const expressions = Object.keys(updates).map((k) => `#${k} = :${k}`)
      const names = Object.fromEntries(Object.keys(updates).map((k) => [`#${k}`, k]))
      const values = Object.fromEntries(Object.keys(updates).map((k) => [`:${k}`, updates[k]]))

      const { Attributes } = await client.send(
        new UpdateCommand({
          TableName: MEMBERS_TABLE,
          Key: { id },
          UpdateExpression: `SET ${expressions.join(', ')}`,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ReturnValues: 'ALL_NEW',
        })
      )
      return Attributes || null
    },

    async deleteMember(id) {
      await client.send(new DeleteCommand({ TableName: MEMBERS_TABLE, Key: { id } }))
      return true
    },

    async listRelationships() {
      const { Items } = await client.send(new ScanCommand({ TableName: RELATIONSHIPS_TABLE }))
      return Items || []
    },

    async getRelationship(id) {
      const { Item } = await client.send(new GetCommand({ TableName: RELATIONSHIPS_TABLE, Key: { id } }))
      return Item || null
    },

    async createRelationship(data) {
      const rel = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      await client.send(new PutCommand({ TableName: RELATIONSHIPS_TABLE, Item: rel }))
      return rel
    },

    async deleteRelationship(id) {
      await client.send(new DeleteCommand({ TableName: RELATIONSHIPS_TABLE, Key: { id } }))
      return true
    },
  }
}
