#!/usr/bin/env bash
# Build the frontend with stack-derived env vars, sync to S3, invalidate CloudFront.
#
# Usage:
#   ENVIRONMENT=dev   ./scripts/deploy-frontend.sh   # default
#   ENVIRONMENT=prod  ./scripts/deploy-frontend.sh
#
# Optional env overrides:
#   AWS_REGION  (default: us-east-1)
#
# Requires deploy-backend.sh to have been run first (reads values from the
# CloudFormation stack so nothing is hardcoded here).
set -euo pipefail

ENVIRONMENT="${ENVIRONMENT:-dev}"
STACK_NAME="family-tree-${ENVIRONMENT}"
REGION="${AWS_REGION:-us-east-1}"

cd "$(dirname "$0")/.."

# ── Read stack outputs ─────────────────────────────────────────────────────────
stack_output() {
  local value
  value=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='${1}'].OutputValue" \
    --output text)
  # AWS CLI returns the string "None" when a key is absent
  if [[ -z "$value" || "$value" == "None" ]]; then
    echo ""
  else
    echo "$value"
  fi
}

echo ""
echo "==> Reading stack outputs from '${STACK_NAME}'..."

API_BASE_URL=$(stack_output ApiBaseUrl)
COGNITO_POOL_ID=$(stack_output CognitoUserPoolId)
COGNITO_CLIENT_ID=$(stack_output CognitoClientId)
FRONTEND_BUCKET=$(stack_output FrontendBucketName)
CLOUDFRONT_URL=$(stack_output CloudFrontUrl)
DISTRIBUTION_ID=$(stack_output CloudFrontDistributionId)

# Validate — all six values are required
MISSING=0
for var in API_BASE_URL COGNITO_POOL_ID COGNITO_CLIENT_ID \
           FRONTEND_BUCKET CLOUDFRONT_URL DISTRIBUTION_ID; do
  if [[ -z "${!var}" ]]; then
    echo "    ERROR: could not read '${var}' from stack '${STACK_NAME}'"
    MISSING=1
  fi
done
if [[ $MISSING -ne 0 ]]; then
  echo ""
  echo "    Stack outputs are incomplete. Has the backend been deployed?"
  echo "    Run:  ./scripts/deploy-backend.sh"
  exit 1
fi

echo "    API base URL:   ${API_BASE_URL}/api"
echo "    User Pool ID:   ${COGNITO_POOL_ID}"
echo "    Client ID:      ${COGNITO_CLIENT_ID}"
echo "    S3 bucket:      ${FRONTEND_BUCKET}"
echo "    CloudFront URL: ${CLOUDFRONT_URL}"
echo "    Distribution:   ${DISTRIBUTION_ID}"

# ── Vite build ─────────────────────────────────────────────────────────────────
# All VITE_ vars are injected at build time from the stack outputs —
# no manual edits to frontend/.env needed for a production build.
echo ""
echo "==> Building frontend (Vite)..."
echo ""

cd frontend

VITE_API_BASE_URL="${API_BASE_URL}/api" \
VITE_COGNITO_USER_POOL_ID="${COGNITO_POOL_ID}" \
VITE_COGNITO_USER_POOL_CLIENT_ID="${COGNITO_CLIENT_ID}" \
VITE_USE_LOCAL_AUTH=false \
  npm run build

# ── S3 sync ────────────────────────────────────────────────────────────────────
echo ""
echo "==> Syncing dist/ → s3://${FRONTEND_BUCKET}"

# Vite adds a content-hash to every asset filename (e.g. index-D7KTqdik.js).
# Those files are safe to cache forever in the browser and at CloudFront.
aws s3 sync dist/ "s3://${FRONTEND_BUCKET}" \
  --region "$REGION" \
  --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude "index.html"

# index.html has no hash in its name and is the SPA entry point.
# Browsers and CloudFront must always re-fetch it so they pick up new
# asset filenames after a deploy.
aws s3 cp dist/index.html "s3://${FRONTEND_BUCKET}/index.html" \
  --region "$REGION" \
  --content-type "text/html" \
  --cache-control "no-cache,no-store,must-revalidate"

# ── CloudFront invalidation ────────────────────────────────────────────────────
echo ""
echo "==> Invalidating CloudFront distribution ${DISTRIBUTION_ID}..."

INVALIDATION_ID=$(aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" \
  --query "Invalidation.Id" \
  --output text)

echo ""
echo "==> Frontend deployed successfully ✓"
echo "    URL:          ${CLOUDFRONT_URL}"
echo "    Invalidation: ${INVALIDATION_ID}"
echo "    (Cache propagation takes ~30-60 seconds)"
echo ""
echo "    If this was the first deploy, re-run deploy-backend.sh to lock"
echo "    the API CORS origin down to ${CLOUDFRONT_URL}."
