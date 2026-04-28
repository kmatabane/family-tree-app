/**
 * Cognito JWT auth middleware.
 * Skipped automatically in local dev mode (USE_LOCAL_DB=true).
 */
import { CognitoJwtVerifier } from 'aws-jwt-verify'

let verifier

function getVerifier() {
  if (!verifier) {
    verifier = CognitoJwtVerifier.create({
      userPoolId: process.env.COGNITO_USER_POOL_ID,
      tokenUse: 'access',
      clientId: process.env.COGNITO_CLIENT_ID,
    })
  }
  return verifier
}

export async function requireAuth(req, res, next) {
  // Bypass auth in local dev mode
  if (process.env.USE_LOCAL_DB === 'true') {
    req.user = { sub: 'local-dev-user', username: 'dev' }
    return next()
  }

  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing or invalid Authorization header' })
  }

  try {
    const token = authHeader.slice(7)
    const payload = await getVerifier().verify(token)
    req.user = payload
    next()
  } catch {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid or expired token' })
  }
}
