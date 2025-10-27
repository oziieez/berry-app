import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const CHECKIN_REWARDS = [100, 200, 300, 400, 500, 750, 1000];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user's latest check-in
    const { data: latestCheckin } = await supabase
      .from('daily_checkins')
      .select('*')
      .eq('user_id', userId)
      .order('checked_in_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let nextDay = 1;
    if (latestCheckin) {
      const lastCheckinDate = new Date(latestCheckin.checked_in_at);
      const now = new Date();
      const hoursSinceLastCheckin = (now.getTime() - lastCheckinDate.getTime()) / (1000 * 60 * 60);

      // Check if already checked in today
      if (hoursSinceLastCheckin < 24) {
        return new Response(
          JSON.stringify({ error: 'Already checked in today', nextCheckinAt: new Date(lastCheckinDate.getTime() + 24 * 60 * 60 * 1000) }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if streak is broken (more than 48 hours)
      if (hoursSinceLastCheckin > 48) {
        nextDay = 1; // Reset streak
      } else {
        nextDay = latestCheckin.day_number < 7 ? latestCheckin.day_number + 1 : 1;
      }
    }

    const rewardPoints = CHECKIN_REWARDS[nextDay - 1];

    // Create check-in record
    const { error: checkinError } = await supabase
      .from('daily_checkins')
      .insert({
        user_id: userId,
        day_number: nextDay,
        reward_points: rewardPoints,
        streak_active: true,
      });

    if (checkinError) throw checkinError;

    // Update user's points balance
    const { data: user } = await supabase
      .from('users')
      .select('points_balance')
      .eq('id', userId)
      .single();

    await supabase
      .from('users')
      .update({ 
        points_balance: (user?.points_balance || 0) + rewardPoints,
        last_active: new Date().toISOString()
      })
      .eq('id', userId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        dayNumber: nextDay, 
        rewardPoints,
        newBalance: (user?.points_balance || 0) + rewardPoints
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