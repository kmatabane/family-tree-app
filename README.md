# Family Tree

A full-stack family tree web application built with React, Node.js/Express, AWS DynamoDB, Cognito, and S3 — deployable to AWS Lambda + CloudFront via SAM.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, React Flow |
| Backend | Node.js, Express (runs locally or as AWS Lambda) |
| Database | AWS DynamoDB (local JSON file for dev) |
| Auth | AWS Cognito |
| File storage | AWS S3 |
| Infrastructure | AWS SAM (template.yaml) |
| CDN | AWS CloudFront |

---

## Project Structure

```
family_tree/
├── frontend/               # React + Vite app
│   ├── src/
│   │   ├── components/     # Shared UI components
│   │   ├── pages/          # Route-level pages (Home, TreeView, MemberProfile)
│   │   ├── hooks/          # Custom React hooks
│   │   └── utils/          # API client, helpers
│   ├── public/
│   ├── index.html
│   └── vite.config.js
│
├── backend/                # Express API (also the Lambda handler)
│   ├── src/
│   │   ├── db/             # DB abstraction (localAdapter / dynamoAdapter)
│   │   ├── middleware/     # Auth, error handling
│   │   ├── routes/         # members, relationships
│   │   ├── app.js          # Express app
│   │   └── lambda.js       # AWS Lambda entry point
│   └── local/
│       └── db.json         # Local dev JSON database
│
├── infrastructure/
│   └── template.yaml       # AWS SAM template (Lambda, DynamoDB, S3, Cognito, CloudFront)
│
├── scripts/
│   ├── deploy-frontend.sh  # Build + sync to S3 + CloudFront invalidation
│   └── deploy-backend.sh   # SAM build + deploy
│
├── .gitignore
├── package.json            # Root workspace (npm workspaces)
└── README.md
```

---

## Local Development (no AWS required)

### Prerequisites

- Node.js 20+
- npm 10+

### Setup

```bash
# 1. Install all dependencies
npm install

# 2. Configure environment files
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
# Leave USE_LOCAL_DB=true in backend/.env for local dev

# 3. Start both frontend and backend
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api
- Health check: http://localhost:4000/health

When `USE_LOCAL_DB=true`, data is persisted to `backend/local/db.json`.

---

## AWS Deployment

### Prerequisites

- AWS CLI configured (`aws configure`)
- AWS SAM CLI installed
- An existing S3 bucket for SAM artifacts

### 1. Deploy backend (Lambda + API Gateway + DynamoDB + Cognito)

```bash
export AWS_REGION=us-east-1
export ENVIRONMENT=dev
export SAM_ARTIFACTS_BUCKET=my-sam-artifacts-bucket

./scripts/deploy-backend.sh
```

Copy the `ApiBaseUrl` and `CognitoUserPoolId` / `CognitoClientId` from the stack outputs.

### 2. Configure frontend environment

```bash
cp frontend/.env.example frontend/.env
# Fill in values from stack outputs:
# VITE_API_BASE_URL=<ApiBaseUrl>
# VITE_COGNITO_USER_POOL_ID=<CognitoUserPoolId>
# VITE_COGNITO_USER_POOL_CLIENT_ID=<CognitoClientId>
# VITE_USE_LOCAL_AUTH=false
```

### 3. Deploy frontend (S3 + CloudFront)

```bash
export ENVIRONMENT=dev
./scripts/deploy-frontend.sh
```

The `CloudFrontUrl` stack output is your public URL.

---

## Environment Variables

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Backend API URL |
| `VITE_COGNITO_REGION` | AWS region |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Cognito App Client ID |
| `VITE_S3_BUCKET` | S3 bucket for photo uploads |
| `VITE_USE_LOCAL_AUTH` | `true` to skip Cognito in local dev |

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `USE_LOCAL_DB` | `true` = JSON file, `false` = DynamoDB |
| `PORT` | Local server port (default: 4000) |
| `AWS_REGION` | AWS region |
| `DYNAMODB_MEMBERS_TABLE` | DynamoDB table name for members |
| `DYNAMODB_RELATIONSHIPS_TABLE` | DynamoDB table name for relationships |
| `S3_PHOTOS_BUCKET` | S3 bucket for photos |
| `COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `COGNITO_CLIENT_ID` | Cognito App Client ID |

---

## API Reference

### Members

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/members` | List all members |
| GET | `/api/members/:id` | Get a member by ID |
| POST | `/api/members` | Create a member |
| PUT | `/api/members/:id` | Update a member |
| DELETE | `/api/members/:id` | Delete a member (cascades relationships) |

### Relationships

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/relationships` | List all relationships |
| POST | `/api/relationships` | Create a relationship (`{ fromId, toId, type }`) |
| DELETE | `/api/relationships/:id` | Delete a relationship |

Relationship types: `"parent"`, `"child"`, `"spouse"`
