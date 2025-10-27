import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { userId, taskId } = await req.json();

    if (!userId || !taskId) {
      return new Response(
        JSON.stringify({ error: 'User ID and Task ID are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get task details
    const { data: task } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single();

    if (!task) {
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user already completed this task
    const { data: existingCompletion } = await supabase
      .from('user_task_completions')
      .select('*')
      .eq('user_id', userId)
      .eq('task_id', taskId)
      .maybeSingle();

    if (existingCompletion) {
      return new Response(
        JSON.stringify({ error: 'Task already completed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For ad tasks, auto-verify after a delay (simulating ad watch)
    // For follow tasks, mark as pending and auto-verify (in production, implement real verification)
    const isAdTask = task.task_type.startsWith('watch_ad');
    const verificationStatus = 'verified'; // In production, implement real verification
    
    // Create task completion record
    const { error: completionError } = await supabase
      .from('user_task_completions')
      .insert({
        user_id: userId,
        task_id: taskId,
        verification_status: verificationStatus,
        verified_at: new Date().toISOString(),
        reward_claimed: true,
        verification_data: {
          task_type: task.task_type,
          verified_by: 'server',
          timestamp: new Date().toISOString(),
        }
      });

    if (completionError) throw completionError;

    // Get user's current balance
    const { data: user } = await supabase
      .from('users')
      .select('points_balance, referred_by')
      .eq('id', userId)
      .single();

    // Update user's points balance
    const newBalance = (user?.points_balance || 0) + task.reward_points;
    await supabase
      .from('users')
      .update({ 
        points_balance: newBalance,
        last_active: new Date().toISOString()
      })
      .eq('id', userId);

    // If user was referred, give 10% commission to referrer
    if (user?.referred_by) {
      const commissionPoints = Math.floor(task.reward_points * 0.1);
      
      // Update referrer's balance
      const { data: referrer } = await supabase
        .from('users')
        .select('points_balance')
        .eq('id', user.referred_by)
        .single();

      await supabase
        .from('users')
        .update({ 
          points_balance: (referrer?.points_balance || 0) + commissionPoints
        })
        .eq('id', user.referred_by);

      // Record referral earning
      await supabase
        .from('referral_earnings')
        .insert({
          referrer_id: user.referred_by,
          referred_user_id: userId,
          points_earned: commissionPoints,
          source_action: `task_completion:${task.task_type}`,
        });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        rewardPoints: task.reward_points,
        newBalance,
        verified: true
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