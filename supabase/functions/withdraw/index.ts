import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const MIN_WITHDRAWAL_USDT = 5; // Minimum withdrawal amount
const POINTS_TO_USDT_RATE = 10000; // 10,000 points = 1 USDT

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { userId, amount, currency, walletAddress } = await req.json();

    if (!userId || !amount || !currency || !walletAddress) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user's current balance
    const { data: user } = await supabase
      .from('users')
      .select('usdt_balance, points_balance')
      .eq('id', userId)
      .single();

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate withdrawal amount
    if (currency === 'USDT') {
      if (amount < MIN_WITHDRAWAL_USDT) {
        return new Response(
          JSON.stringify({ error: `Minimum withdrawal is ${MIN_WITHDRAWAL_USDT} USDT` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (user.usdt_balance < amount) {
        return new Response(
          JSON.stringify({ error: 'Insufficient balance' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Deduct from user's balance
      await supabase
        .from('users')
        .update({ 
          usdt_balance: user.usdt_balance - amount,
          last_active: new Date().toISOString()
        })
        .eq('id', userId);
    }

    // Create withdrawal request
    const { data: withdrawal, error: withdrawalError } = await supabase
      .from('withdrawal_requests')
      .insert({
        user_id: userId,
        amount,
        currency,
        wallet_address: walletAddress,
        status: 'pending',
      })
      .select()
      .single();

    if (withdrawalError) throw withdrawalError;

    return new Response(
      JSON.stringify({ 
        success: true, 
        withdrawal,
        message: 'Withdrawal request submitted successfully. It will be processed within 24 hours.'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});