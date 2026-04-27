/**
 * AWS Lambda entry point.
 * Wraps the Express app with serverless-http so it can handle
 * API Gateway proxy events without modification.
 */
import serverless from 'serverless-http'
import app from './app.js'

export const handler = serverless(app)
