# Telegram Mini App - Earn & Reward Platform

A complete Telegram Mini App with secure server-side verification, task completion system, referral program, and TON wallet integration.

## Features

### 1. Home Page
- Beautiful background design with atmospheric imagery
- 7-day check-in card system with progressive rewards (100-1000 points)
- Visual streak tracking with locked/unlocked states
- User balance display (Points & USDT)
- Quick stats dashboard

### 2. Earn Page
- **Follow Tasks**: Twitter, Telegram Channel, Telegram Group (1000 points each)
- **Ad Tasks**: 4 different ad viewing tasks (300 points each)
- Server-side verification system prevents manipulation
- Real-time task completion tracking
- Automatic reward distribution with referral commission

### 3. Referral Page
- 10% commission system on all referral earnings
- Unique referral link for each user
- Real-time tracking of total referrals and earnings
- Copy-to-clipboard functionality
- Recent earnings history

### 4. Wallet Page
- TON wallet connection (Tonkeeper, MyTonWallet, Tonhub, Bitget)
- Dual currency display: Points & USDT
- Points to USDT conversion (10,000 points = 1 USDT)
- Withdraw functionality with minimum $5 threshold
- Server-side validation for all transactions

## Security Features

### Server-Side Protection
- All balance modifications are SERVER-ONLY operations
- Clients can only READ balances, never UPDATE them directly
- Task completion requires server verification
- Withdrawal requests are processed server-side
- Referral commissions calculated and distributed server-side
- Row Level Security (RLS) enabled on all database tables

### Anti-Bot Measures
- Server verification for all task completions
- Unique user identification via Telegram ID
- Rate limiting on check-ins (24-hour cooldown)
- Transaction logging for audit trails
- Validation of all user actions through Edge Functions

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: TailwindCSS
- **Database**: Supabase (PostgreSQL)
- **Backend**: Supabase Edge Functions (Deno)
- **Wallet Integration**: TON Connect UI React
- **Telegram**: Telegram WebApp SDK

## Database Schema

### Tables
1. **users** - User profiles with balances (server-controlled)
2. **daily_checkins** - 7-day check-in tracking
3. **tasks** - Available tasks (follows, ads, etc)
4. **user_task_completions** - Completed tasks with verification status
5. **referral_earnings** - Commission tracking for referrals
6. **withdrawal_requests** - Withdrawal history and processing

## Edge Functions

1. **init-user** - Initialize/login user from Telegram data
2. **daily-checkin** - Process daily check-in with rewards
3. **verify-task** - Verify task completion and distribute rewards
4. **withdraw** - Process withdrawal requests

## Setup Instructions

### 1. Environment Variables
The `.env` file contains your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Database
The database schema is already set up with:
- All required tables
- Row Level Security policies
- Default tasks
- Indexes for performance

### 3. Edge Functions
All Edge Functions are deployed:
- `init-user`
- `daily-checkin`
- `verify-task`
- `withdraw`

### 4. Running the App

**Development:**
```bash
npm install
npm run dev
```

**Production Build:**
```bash
npm run build
npm run preview
```

### 5. Telegram Bot Setup

1. Create a bot with [@BotFather](https://t.me/botfather)
2. Get your bot token
3. Set up Mini App URL in BotFather
4. Enable inline mode if needed
5. Update referral link in `ReferralPage.tsx` with your bot username

## How It Works

### User Flow
1. User opens the Mini App in Telegram
2. User data is sent to `init-user` Edge Function
3. New user account created or existing user loaded
4. User can complete tasks, check in daily, refer friends
5. All actions are verified server-side
6. Points are awarded automatically
7. User can connect TON wallet and withdraw USDT

### Task Verification Flow
1. User clicks task button
2. For follow tasks: Opens external link
3. Request sent to `verify-task` Edge Function
4. Server verifies and awards points
5. If user was referred, 10% commission sent to referrer
6. Balance updated server-side only

### Referral Commission Flow
1. User A shares referral link with User B
2. User B signs up with referral code
3. User B completes a task (e.g., 1000 points)
4. User B receives 1000 points
5. User A automatically receives 100 points (10% commission)
6. Commission tracked in `referral_earnings` table

### Withdrawal Flow
1. User connects TON wallet
2. User enters withdrawal amount (minimum $5 USDT)
3. Request sent to `withdraw` Edge Function
4. Server validates balance and creates withdrawal request
5. Balance deducted immediately
6. Withdrawal processed within 24 hours
7. Transaction hash recorded when completed

## Customization

### Update Task Rewards
Edit the default tasks in the migration file or update via Supabase dashboard.

### Change Check-in Rewards
Modify the `CHECKIN_REWARDS` array in `daily-checkin` Edge Function.

### Adjust Commission Rate
Change the commission calculation in `verify-task` Edge Function (currently 10%).

### Update Conversion Rate
Modify `POINTS_TO_USDT_RATE` in withdraw Edge Function (currently 10,000:1).

## Important Notes

### For Production Use
1. Implement real social media verification (Twitter API, Telegram Bot API)
2. Set up actual payment processing for withdrawals
3. Add rate limiting to Edge Functions
4. Implement email/notification system for withdrawals
5. Add admin dashboard for managing tasks and users
6. Set up monitoring and error tracking
7. Update TON Connect manifest URL to your own

### Testing
- The app includes test user data for development
- Replace test values with actual Telegram WebApp data in production
- Test all Edge Functions thoroughly before launch

## License

This project is provided as-is for educational and commercial use.
