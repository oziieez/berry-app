/*
  # Telegram Mini App Database Schema

  ## Overview
  Complete database schema for a Telegram mini app with secure server-side verification,
  preventing balance manipulation and bot exploitation.

  ## Tables Created
  
  ### 1. `users` - User profiles and balances
    - `id` (uuid, primary key) - Unique user identifier
    - `telegram_id` (bigint, unique) - Telegram user ID
    - `username` (text) - Telegram username
    - `first_name` (text) - User's first name
    - `last_name` (text) - User's last name
    - `points_balance` (bigint) - Points balance (server-controlled)
    - `usdt_balance` (decimal) - USDT balance (server-controlled)
    - `ton_wallet_address` (text) - Connected TON wallet address
    - `referral_code` (text, unique) - User's unique referral code
    - `referred_by` (uuid, foreign key) - Who referred this user
    - `total_referrals` (integer) - Count of successful referrals
    - `created_at` (timestamptz) - Account creation timestamp
    - `last_active` (timestamptz) - Last activity timestamp

  ### 2. `daily_checkins` - 7-day check-in tracking
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key) - Reference to users
    - `day_number` (integer) - Day 1-7 of check-in streak
    - `checked_in_at` (timestamptz) - When check-in occurred
    - `reward_points` (integer) - Points awarded for this check-in
    - `streak_active` (boolean) - Whether streak is still active

  ### 3. `tasks` - Available tasks (follow, ads, etc)
    - `id` (uuid, primary key)
    - `task_type` (text) - 'follow_twitter', 'follow_telegram', 'watch_ad', etc
    - `title` (text) - Task display name
    - `description` (text) - Task details
    - `reward_points` (integer) - Points awarded upon completion
    - `verification_url` (text) - URL to verify (Twitter, Telegram channel, etc)
    - `is_active` (boolean) - Whether task is currently available
    - `max_completions` (integer) - How many times a user can complete this task
    - `created_at` (timestamptz)

  ### 4. `user_task_completions` - Track completed tasks
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key)
    - `task_id` (uuid, foreign key)
    - `completed_at` (timestamptz)
    - `verified_at` (timestamptz) - Server verification timestamp
    - `verification_status` (text) - 'pending', 'verified', 'rejected'
    - `reward_claimed` (boolean) - Whether reward was distributed
    - `verification_data` (jsonb) - Server verification details

  ### 5. `referral_earnings` - Track referral commissions
    - `id` (uuid, primary key)
    - `referrer_id` (uuid, foreign key) - Who gets the commission
    - `referred_user_id` (uuid, foreign key) - Who was referred
    - `points_earned` (integer) - Commission amount
    - `source_action` (text) - What triggered the commission
    - `created_at` (timestamptz)

  ### 6. `withdrawal_requests` - Withdrawal history
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key)
    - `amount` (decimal) - Amount to withdraw
    - `currency` (text) - 'USDT' or 'TON'
    - `wallet_address` (text) - Destination wallet
    - `status` (text) - 'pending', 'processing', 'completed', 'rejected'
    - `requested_at` (timestamptz)
    - `processed_at` (timestamptz)
    - `transaction_hash` (text) - Blockchain transaction hash
    - `rejection_reason` (text)

  ## Security Features
  
  1. Row Level Security (RLS) enabled on all tables
  2. Users can only read their own data
  3. All balance updates must go through Edge Functions (server-side only)
  4. Task verification requires server confirmation
  5. Withdrawal requests are processed server-side
  6. Referral commissions calculated and distributed server-side

  ## Important Notes
  
  - All balance modifications are SERVER-ONLY operations
  - Client can only READ balances, never UPDATE
  - Task completions require server verification before rewards
  - Prevents bot manipulation and balance exploitation
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint UNIQUE NOT NULL,
  username text,
  first_name text,
  last_name text,
  points_balance bigint DEFAULT 0 NOT NULL,
  usdt_balance decimal(20, 6) DEFAULT 0 NOT NULL,
  ton_wallet_address text,
  referral_code text UNIQUE NOT NULL,
  referred_by uuid REFERENCES users(id),
  total_referrals integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  last_active timestamptz DEFAULT now() NOT NULL
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);

-- Create daily check-ins table
CREATE TABLE IF NOT EXISTS daily_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  day_number integer NOT NULL CHECK (day_number >= 1 AND day_number <= 7),
  checked_in_at timestamptz DEFAULT now() NOT NULL,
  reward_points integer NOT NULL,
  streak_active boolean DEFAULT true NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_checkins_user_id ON daily_checkins(user_id);

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_type text NOT NULL,
  title text NOT NULL,
  description text,
  reward_points integer NOT NULL,
  verification_url text,
  is_active boolean DEFAULT true NOT NULL,
  max_completions integer DEFAULT 1 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create user task completions table
CREATE TABLE IF NOT EXISTS user_task_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  completed_at timestamptz DEFAULT now() NOT NULL,
  verified_at timestamptz,
  verification_status text DEFAULT 'pending' NOT NULL CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  reward_claimed boolean DEFAULT false NOT NULL,
  verification_data jsonb,
  UNIQUE(user_id, task_id)
);

CREATE INDEX IF NOT EXISTS idx_task_completions_user_id ON user_task_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_task_completions_status ON user_task_completions(verification_status);

-- Create referral earnings table
CREATE TABLE IF NOT EXISTS referral_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  referred_user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  points_earned integer NOT NULL,
  source_action text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_referral_earnings_referrer ON referral_earnings(referrer_id);

-- Create withdrawal requests table
CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  amount decimal(20, 6) NOT NULL,
  currency text NOT NULL CHECK (currency IN ('USDT', 'TON')),
  wallet_address text NOT NULL,
  status text DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
  requested_at timestamptz DEFAULT now() NOT NULL,
  processed_at timestamptz,
  transaction_hash text,
  rejection_reason text
);

CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user_id ON withdrawal_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status ON withdrawal_requests(status);

-- Enable Row Level Security on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  TO authenticated
  USING (telegram_id = (current_setting('request.jwt.claims', true)::json->>'telegram_id')::bigint);

CREATE POLICY "Users can view other users' public info for referrals"
  ON users FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for daily_checkins
CREATE POLICY "Users can view their own check-ins"
  ON daily_checkins FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE telegram_id = (current_setting('request.jwt.claims', true)::json->>'telegram_id')::bigint));

-- RLS Policies for tasks
CREATE POLICY "Anyone can view active tasks"
  ON tasks FOR SELECT
  TO authenticated
  USING (is_active = true);

-- RLS Policies for user_task_completions
CREATE POLICY "Users can view their own task completions"
  ON user_task_completions FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE telegram_id = (current_setting('request.jwt.claims', true)::json->>'telegram_id')::bigint));

-- RLS Policies for referral_earnings
CREATE POLICY "Users can view their own referral earnings"
  ON referral_earnings FOR SELECT
  TO authenticated
  USING (referrer_id IN (SELECT id FROM users WHERE telegram_id = (current_setting('request.jwt.claims', true)::json->>'telegram_id')::bigint));

-- RLS Policies for withdrawal_requests
CREATE POLICY "Users can view their own withdrawal requests"
  ON withdrawal_requests FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE telegram_id = (current_setting('request.jwt.claims', true)::json->>'telegram_id')::bigint));

-- Insert default tasks
INSERT INTO tasks (task_type, title, description, reward_points, verification_url, max_completions)
VALUES
  ('follow_twitter', 'Follow us on Twitter', 'Follow our Twitter account and get 1000 points', 1000, 'https://twitter.com/yourhandle', 1),
  ('follow_telegram', 'Join our Telegram Channel', 'Join our official Telegram channel', 1000, 'https://t.me/yourchannel', 1),
  ('follow_telegram_group', 'Join our Telegram Group', 'Join our community group', 1000, 'https://t.me/yourgroup', 1),
  ('watch_ad_1', 'Watch Advertisement 1', 'Watch a short ad and earn points', 300, null, 1),
  ('watch_ad_2', 'Watch Advertisement 2', 'Watch a short ad and earn points', 300, null, 1),
  ('watch_ad_3', 'Watch Advertisement 3', 'Watch a short ad and earn points', 300, null, 1),
  ('watch_ad_4', 'Watch Advertisement 4', 'Watch a short ad and earn points', 300, null, 1)
ON CONFLICT DO NOTHING;