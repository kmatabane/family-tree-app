import { Router } from 'express'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { v4 as uuidv4 } from 'uuid'

const router = Router()

const BUCKET  = process.env.S3_PHOTOS_BUCKET
const REGION  = process.env.AWS_REGION || 'us-east-1'
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp'])

const s3 = new S3Client({ region: REGION })

// POST /api/photos/presign
// Body: { filename, contentType, memberId? }
// Returns: { uploadUrl, objectUrl }
router.post('/presign', async (req, res, next) => {
  try {
    if (!BUCKET) {
      return res.status(503).json({ error: 'S3_NOT_CONFIGURED', message: 'Photo uploads are not configured' })
    }

    const { filename = '', contentType, memberId } = req.body

    if (!contentType || !ALLOWED.has(contentType)) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'contentType must be image/jpeg, image/png, or image/webp',
      })
    }

    const ext    = filename.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    const folder = memberId || uuidv4()
    const key    = `photos/${folder}/${uuidv4()}.${ext}`

    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: 120 },
    )

    const objectUrl = `https://${BUCKET}.s3.${REGION}.amazonaws.com/${key}`

    res.json({ uploadUrl, objectUrl })
  } catch (err) { next(err) }
})

export default router
