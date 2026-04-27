/**
 * Local JSON file adapter — implements the same interface as dynamoAdapter
 * so routes are completely unaware of which backend is in use.
 *
 * Shape of db.json:
 * {
 *   "members": { "<id>": { ...member } },
 *   "relationships": { "<id>": { ...relationship } }
 * }
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { dirname } from 'path'
import { v4 as uuidv4 } from 'uuid'

function loadFile(filePath) {
  if (!existsSync(filePath)) {
    mkdirSync(dirname(filePath), { recursive: true })
    writeFileSync(filePath, JSON.stringify({ members: {}, relationships: {} }, null, 2))
  }
  return JSON.parse(readFileSync(filePath, 'utf8'))
}

function saveFile(filePath, data) {
  writeFileSync(filePath, JSON.stringify(data, null, 2))
}

export function createLocalAdapter(filePath) {
  return {
    // Members
    async listMembers() {
      const db = loadFile(filePath)
      return Object.values(db.members)
    },

    async getMember(id) {
      const db = loadFile(filePath)
      return db.members[id] || null
    },

    async createMember(data) {
      const db = loadFile(filePath)
      const member = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      db.members[member.id] = member
      saveFile(filePath, db)
      return member
    },

    async updateMember(id, data) {
      const db = loadFile(filePath)
      if (!db.members[id]) return null
      db.members[id] = { ...db.members[id], ...data, updatedAt: new Date().toISOString() }
      saveFile(filePath, db)
      return db.members[id]
    },

    async deleteMember(id) {
      const db = loadFile(filePath)
      if (!db.members[id]) return false
      delete db.members[id]
      // Cascade: remove relationships that reference this member
      for (const [rid, rel] of Object.entries(db.relationships)) {
        if (rel.fromId === id || rel.toId === id) delete db.relationships[rid]
      }
      saveFile(filePath, db)
      return true
    },

    // Relationships
    async listRelationships() {
      const db = loadFile(filePath)
      return Object.values(db.relationships)
    },

    async getRelationship(id) {
      const db = loadFile(filePath)
      return db.relationships[id] || null
    },

    async createRelationship(data) {
      const db = loadFile(filePath)
      const rel = { id: uuidv4(), createdAt: new Date().toISOString(), ...data }
      db.relationships[rel.id] = rel
      saveFile(filePath, db)
      return rel
    },

    async deleteRelationship(id) {
      const db = loadFile(filePath)
      if (!db.relationships[id]) return false
      delete db.relationships[id]
      saveFile(filePath, db)
      return true
    },
  }
}
