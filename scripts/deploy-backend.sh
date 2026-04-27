#!/usr/bin/env bash
# Deploy backend via AWS SAM (Lambda + API Gateway + DynamoDB + Cognito)
set -euo pipefail

ENVIRONMENT="${ENVIRONMENT:-dev}"
STACK_NAME="family-tree-${ENVIRONMENT}"
REGION="${AWS_REGION:-us-east-1}"
SAM_BUCKET="${SAM_ARTIFACTS_BUCKET:-}"

if [[ -z "$SAM_BUCKET" ]]; then
  echo "ERROR: SAM_ARTIFACTS_BUCKET env variable is required (an existing S3 bucket for SAM build artifacts)."
  exit 1
fi

echo "==> SAM build..."
cd "$(dirname "$0")/.."
sam build \
  --template infrastructure/template.yaml \
  --build-dir .aws-sam/build

echo "==> SAM deploy (stack: ${STACK_NAME})..."
sam deploy \
  --template-file .aws-sam/build/template.yaml \
  --stack-name "$STACK_NAME" \
  --s3-bucket "$SAM_BUCKET" \
  --capabilities CAPABILITY_IAM \
  --region "$REGION" \
  --parameter-overrides \
      Environment="$ENVIRONMENT" \
  --no-fail-on-empty-changeset

echo "==> Stack outputs:"
aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs" \
  --output table

echo "==> Backend deployed successfully."
