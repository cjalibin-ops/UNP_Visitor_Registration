# Vercel Deployment Guide

## Prerequisites

1. **Vercel Account** - Sign up at [vercel.com](https://vercel.com)
2. **Vercel Postgres Database** - Create one in your Vercel dashboard

## Database Setup

### Option 1: Vercel Postgres (Recommended)

1. Go to your Vercel dashboard → Storage → Create Database
2. Select **Postgres** 
3. Name it `visitor-management` and create it
4. Go to the `.env.local` tab and copy your connection string
5. In your project settings → Environment Variables, add:
   - `POSTGRES_URL` = your postgres connection string
   - `VISITOR_ALLOWED_ORIGINS` = your production domain (e.g., `https://your-app.vercel.app`)

### Database Schema

Run this SQL in the Vercel Postgres query console:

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

### Option 2: Supabase (Alternative)

1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings → Database → Connection string (Transaction mode)
4. Copy the connection string
5. In Vercel environment variables:
   - `POSTGRES_URL` = your supabase connection string
   - Replace `[YOUR-PASSWORD]` with your actual password

## Deployment Steps

### 1. Install Dependencies

```bash
cd UNP_Visitor_Registration
npm install
```

### 2. Test Locally (Optional)

```bash
# Set up local environment variables
echo "POSTGRES_URL=your_postgres_url" > .env.local
echo "VISITOR_ALLOWED_ORIGINS=http://localhost:3000" >> .env.local

# Run local development server
npm run dev
```

Visit `http://localhost:3000` to test.

### 3. Deploy to Vercel

**Method A: Using Vercel CLI**

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

**Method B: Using GitHub (Recommended)**

1. Push your code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your GitHub repository
4. Vercel will auto-detect the configuration
5. Add environment variables in the project settings:
   - `POSTGRES_URL`
   - `VISITOR_ALLOWED_ORIGINS`
6. Click Deploy

## Environment Variables

Set these in your Vercel project settings:

| Variable | Description | Example |
|----------|-------------|---------|
| `POSTGRES_URL` | PostgreSQL connection string | `postgres://user:pass@host/db` |
| `VISITOR_ALLOWED_ORIGINS` | Comma-separated allowed origins | `https://your-app.vercel.app,https://www.your-domain.com` |

## Post-Deployment

1. **Update CORS**: Add your production URL to `VISITOR_ALLOWED_ORIGINS`
2. **Test the form**: Visit your Vercel URL and test visitor registration
3. **Monitor**: Check Vercel logs if you encounter any issues

## Security Notes

✅ All user inputs are validated server-side  
✅ SQL injection protected with parameterized queries  
✅ CORS restricted to allowed origins only  
✅ Request size limited to 10KB  
✅ HTTPS enforced automatically by Vercel  

## Rate Limiting (Optional Enhancement)

To add rate limiting, install `@upstash/ratelimit`:

```bash
npm install @upstash/ratelimit @upstash/redis
```

Then modify `api/visitor-registration.js` to include rate limiting logic.

## Troubleshooting

### "Origin not allowed" error
- Make sure your production URL is in `VISITOR_ALLOWED_ORIGINS`
- Check that CORS headers are being set correctly

### Database connection failed
- Verify `POSTGRES_URL` is set correctly in Vercel environment variables
- Ensure your database is accessible (check firewall/IP allowlist)

### Function timeout
- Vercel free tier has 10s timeout for serverless functions
- Upgrade to Pro for 60s timeout if needed

## Migration from PHP/XAMPP

Your old setup required:
- ❌ XAMPP Apache + MySQL
- ❌ PHP runtime
- ❌ Local server

New Vercel setup:
- ✅ Fully serverless (no server management)
- ✅ Auto-scaling
- ✅ Global CDN
- ✅ HTTPS by default
- ✅ Zero-downtime deployments

## Support

For issues, check:
- Vercel deployment logs: `vercel logs`
- Vercel dashboard: [vercel.com/dashboard](https://vercel.com/dashboard)
- Database logs in your Postgres provider dashboard
