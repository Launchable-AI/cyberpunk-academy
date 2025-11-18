# AWS Deployment Guide

## Architecture

**Frontend**: Static files (Vite build) → S3 + CloudFront or Netlify
**Backend**: Express server → AWS EC2, ECS, or Lambda + API Gateway

## Option 1: EC2 (Simplest)

### 1. Launch EC2 Instance
- Amazon Linux 2023 or Ubuntu
- t3.micro (free tier eligible)
- Open port 3001 in security group

### 2. Deploy

```bash
# SSH into EC2
ssh -i your-key.pem ec2-user@your-instance

# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# Clone/upload your code
git clone your-repo
cd hacker_academy

# Install dependencies
npm install --production

# Set environment variables
echo "OPENROUTER_API_KEY=sk-or-v1-xxx" >> .env.local
echo "PORT=3001" >> .env.local
echo "FRONTEND_URL=https://your-frontend.com" >> .env.local

# Start server with PM2
npm install -g pm2
pm2 start server/index.js --name hacker-academy-api
pm2 save
pm2 startup
```

### 3. Use Nginx as reverse proxy (optional)

```nginx
server {
    listen 80;
    server_name api.hacker-academy.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # SSE support
        proxy_buffering off;
        proxy_read_timeout 86400;
    }
}
```

## Option 2: AWS Lambda + API Gateway (Serverless)

Use AWS SAM or Serverless Framework:

```yaml
# serverless.yml
service: hacker-academy-api

provider:
  name: aws
  runtime: nodejs20.x
  environment:
    OPENROUTER_API_KEY: ${env:OPENROUTER_API_KEY}

functions:
  chat:
    handler: server/lambda.handler
    events:
      - http:
          path: api/chat
          method: post
          cors: true
```

## Option 3: ECS Fargate (Containerized)

```dockerfile
# Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY server ./server
EXPOSE 3001
CMD ["node", "server/index.js"]
```

## Frontend Deployment

**Option A: Netlify (Static)**
- Build: `npm run build`
- Deploy `dist/` folder
- Set env var: `VITE_API_URL=https://api.hacker-academy.com/api/chat`

**Option B: S3 + CloudFront**
```bash
# Build
npm run build

# Upload to S3
aws s3 sync dist/ s3://your-bucket --delete

# Invalidate CloudFront
aws cloudfront create-invalidation --distribution-id YOUR_ID --paths "/*"
```

## Development Setup

```bash
# Terminal 1: Backend
npm run dev:server

# Terminal 2: Frontend
npm run dev

# Or run both together:
npm run dev:all
```

## Environment Variables

**Development** (`.env.local`):
```bash
OPENROUTER_API_KEY=sk-or-v1-xxx
PORT=3001
FRONTEND_URL=http://localhost:5173
```

**Production** (AWS):
```bash
OPENROUTER_API_KEY=sk-or-v1-xxx
PORT=3001
FRONTEND_URL=https://your-frontend-domain.com
```

## Estimated AWS Costs

**EC2 t3.micro**: ~$8/month (or free tier)
**Lambda**: ~$0.20/month (low traffic)
**S3 + CloudFront**: ~$1/month

---

**Recommended for beginners**: EC2 + PM2
**Recommended for scale**: ECS Fargate
**Recommended for serverless**: Lambda + API Gateway
