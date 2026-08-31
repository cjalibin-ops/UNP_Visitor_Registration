# Quick Deployment Checklist

## Step 1: Create Vercel Account & Database

### 1.1 Sign up for Vercel
Go to: https://vercel.com/signup
- Sign up with GitHub (recommended) or email

### 1.2 Create Neon Postgres Database
Since Vercel now uses Neon for Postgres:

**Option A: Through Vercel Dashboard**
1. Go to: https://vercel.com/dashboard
2. Click "Storage" tab
3. Click "Create Database"
4. Select "Postgres (Neon)"
5. Name it: `visitor-management`
6. Select region closest to your users (e.g., US East for Philippines)
7. Click "Create"

**Option B: Direct Neon Setup**
1. Go to: https://neon.tech
2. Sign up (free tier available)
3. Create a new project: `visitor-management`
4. Copy your connection string from the dashboard

### 1.3 Set Up Database Schema
1. In Neon Console, go to SQL Editor
2. Run this SQL:

```sql
CREATE TABLE IF NOT EXISTS visitor_register (
  id SERIAL PRIMARY KEY,
  lastName VARCHAR(100) NOT NULL,
  firstName VARCHAR(100) NOT NULL,
  middleName VARCHAR(10),
  phoneNumber VARCHAR(20) NOT NULL,
  province VARCHAR(150) NOT NULL,
  municipality VARCHAR(150) NOT NULL,
  barangay VARCHAR(150) NOT NULL,
  register_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_visitor_identity ON visitor_register (lastName, firstName, phoneNumber);
```

## Step 2: Deploy to Vercel

### Method 1: Using GitHub (Easiest - Recommended)

1. **Create GitHub Repository**
   ```bash
   cd C:\xampp\htdocs\UNP-Visitor-Monitoring\UNP_Visitor_Registration
   git init
   git add .
   git commit -m "Initial commit - Vercel ready"
   ```

2. **Push to GitHub**
   - Create a new repo on GitHub: https://github.com/new
   - Name it: `unp-visitor-registration`
   - Run:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/unp-visitor-registration.git
   git branch -M main
   git push -u origin main
   ```

3. **Import to Vercel**
   - Go to: https://vercel.com/new
   - Click "Import Git Repository"
   - Select your `unp-visitor-registration` repo
   - Vercel will auto-detect configuration

4. **Add Environment Variables**
   Before deploying, add these in the Vercel import screen:
   - `POSTGRES_URL` = Your Neon connection string
   - `VISITOR_ALLOWED_ORIGINS` = Leave empty for now (will add after deployment)

5. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete (2-3 minutes)

6. **Update CORS**
   After deployment:
   - Copy your Vercel URL (e.g., `https://unp-visitor-registration.vercel.app`)
   - Go to Project Settings → Environment Variables
   - Edit `VISITOR_ALLOWED_ORIGINS` and set it to your deployment URL
   - Redeploy (Vercel will auto-redeploy after env var change)

### Method 2: Using Vercel CLI

Run these commands:

```bash
cd C:\xampp\htdocs\UNP-Visitor-Monitoring\UNP_Visitor_Registration

# Login to Vercel
vercel login

# Deploy (first time will be interactive)
vercel

# Follow the prompts:
# - Set up and deploy? Y
# - Which scope? (your account)
# - Link to existing project? N
# - Project name? unp-visitor-registration
# - Directory? ./
# - Override settings? N
```

After first deployment, set environment variables:

```bash
# Set Postgres URL
vercel env add POSTGRES_URL

# When prompted:
# - Enter value: (paste your Neon connection string)
# - Which environment? Production, Preview, Development (select all)

# Set allowed origins (use your deployed URL)
vercel env add VISITOR_ALLOWED_ORIGINS

# When prompted:
# - Enter value: https://your-app.vercel.app
# - Which environment? Production, Preview, Development (select all)

# Deploy to production with environment variables
vercel --prod
```

## Step 3: Verify Deployment

1. Visit your Vercel URL
2. Test the registration form:
   - Fill in name, phone (+639XXXXXXXXX)
   - Select province, municipality, barangay
   - Click "Register Visitor"
   - Should see success message

## Troubleshooting

### "Origin not allowed" error
```bash
# Check your environment variables
vercel env ls

# Add your Vercel URL to allowed origins
vercel env add VISITOR_ALLOWED_ORIGINS
# Value: https://your-actual-vercel-url.vercel.app
```

### Database connection error
```bash
# Verify POSTGRES_URL is set
vercel env ls

# Check the connection string format:
# Should be: postgres://user:password@host/database
```

### Deployment fails
```bash
# Check logs
vercel logs

# Or view in dashboard
# https://vercel.com/dashboard
```

## Current Status
- ✅ Dependencies installed
- ✅ Backend converted to serverless
- ✅ Neon database package added
- ✅ Vercel CLI installed
- ⏳ Awaiting database setup
- ⏳ Awaiting deployment

## Next Action
Choose your deployment method and follow the steps above!
