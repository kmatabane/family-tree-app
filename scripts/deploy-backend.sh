#!/usr/bin/env bash
# Deploy backend via AWS SAM (Lambda + API Gateway + DynamoDB + Cognito + S3 photos bucket).
#
# Usage:
#   ENVIRONMENT=dev   ./scripts/deploy-backend.sh   # default
#   ENVIRONMENT=prod  ./scripts/deploy-backend.sh
#
# Optional env overrides:
#   AWS_REGION            (default: us-east-1)
#   SAM_ARTIFACTS_BUCKET  (auto-derived from account ID if not set)
set -euo pipefail

ENVIRONMENT="${ENVIRONMENT:-dev}"
STACK_NAME="family-tree-${ENVIRONMENT}"
REGION="${AWS_REGION:-us-east-1}"

# Move to repo root regardless of where the script is called from
cd "$(dirname "$0")/.."

# ── SAM artifacts bucket ───────────────────────────────────────────────────────
# Holds the packaged Lambda zip between builds. Auto-created on first run.
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ARTIFACTS_BUCKET="${SAM_ARTIFACTS_BUCKET:-family-tree-sam-${ACCOUNT_ID}-${REGION}}"

if ! aws s3 ls "s3://${ARTIFACTS_BUCKET}" --region "$REGION" &>/dev/null; then
  echo "==> Creating SAM artifacts bucket: s3://${ARTIFACTS_BUCKET}"
  aws s3 mb "s3://${ARTIFACTS_BUCKET}" --region "$REGION"
  # Versioning keeps old builds recoverable
  aws s3api put-bucket-versioning \
    --bucket "$ARTIFACTS_BUCKET" \
    --versioning-configuration Status=Enabled
fi

# ── CORS origin ────────────────────────────────────────────────────────────────
# First deploy: use '*' because CloudFront URL isn't known yet.
# Subsequent deploys: carry the real CloudFront URL forward so the API
# rejects requests from other origins.
CORS_ORIGIN="*"
if aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" --region "$REGION" &>/dev/null; then
  CF_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='CloudFrontUrl'].OutputValue" \
    --output text)
  if [[ -n "$CF_URL" && "$CF_URL" != "None" ]]; then
    CORS_ORIGIN="$CF_URL"
  fi
fi

# ── Build ──────────────────────────────────────────────────────────────────────
echo ""
echo "==> sam build"
echo "    template: infrastructure/template.yaml"
echo "    output:   .aws-sam/build/"
echo ""
sam build \
  --template infrastructure/template.yaml \
  --build-dir .aws-sam/build

# ── Deploy ─────────────────────────────────────────────────────────────────────
echo ""
echo "==> sam deploy"
echo "    stack:      ${STACK_NAME}"
echo "    region:     ${REGION}"
echo "    env:        ${ENVIRONMENT}"
echo "    CorsOrigin: ${CORS_ORIGIN}"
echo ""
sam deploy \
  --template-file .aws-sam/build/template.yaml \
  --stack-name "$STACK_NAME" \
  --s3-bucket "$ARTIFACTS_BUCKET" \
  --s3-prefix "$STACK_NAME" \
  --capabilities CAPABILITY_IAM \
  --region "$REGION" \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset \
  --parameter-overrides \
    Environment="$ENVIRONMENT" \
    CorsOrigin="$CORS_ORIGIN"

# ── Print outputs ──────────────────────────────────────────────────────────────
echo ""
echo "==> Stack outputs"
aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs" \
  --output table

echo ""
echo "==> Backend deployed successfully ✓"

if [[ "$CORS_ORIGIN" == "*" ]]; then
  echo ""
  echo "    API CORS is currently open ('*')."
  echo "    Run deploy-frontend.sh, then re-run this script to lock"
  echo "    CORS down to the CloudFront URL."
fi
