#!/usr/bin/env bash
# Deploy frontend to S3 + invalidate CloudFront cache
set -euo pipefail

ENVIRONMENT="${ENVIRONMENT:-dev}"
STACK_NAME="family-tree-${ENVIRONMENT}"
REGION="${AWS_REGION:-us-east-1}"

echo "==> Building frontend..."
cd "$(dirname "$0")/../frontend"
npm run build

echo "==> Fetching S3 bucket name from CloudFormation..."
BUCKET=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
  --output text)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='CloudFrontUrl'].OutputValue" \
  --output text | grep -oP 'https://\K[^.]+')

echo "==> Syncing dist/ to s3://${BUCKET} ..."
aws s3 sync dist/ "s3://${BUCKET}" \
  --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude "index.html"

aws s3 cp dist/index.html "s3://${BUCKET}/index.html" \
  --cache-control "no-cache,no-store,must-revalidate"

echo "==> Invalidating CloudFront cache..."
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*"

echo "==> Frontend deployed successfully."
