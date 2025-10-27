import { useState, useEffect } from 'react';
import { Calendar, CheckCircle2, Lock, Coins } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { API_URL } from '../lib/supabase';

export const HomePage = () => {
  const { user, refreshUser } = useApp();
  const [checkins, setCheckins] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const dailyRewards = [100, 200, 300, 400, 500, 750, 1000];

  const handleCheckin = async () => {
    if (!user || loading) return;

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/daily-checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage(`Check-in successful! You earned ${data.rewardPoints} points!`);
        await refreshUser();
        loadCheckins();
      } else {
        setMessage(data.error || 'Check-in failed');
      }
    } catch (error) {
      setMessage('Failed to check in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadCheckins = async () => {
    if (!user) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/daily_checkins?user_id=eq.${user.id}&order=checked_in_at.desc&limit=7`,
        {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        }
      );

      const data = await response.json();
      if (Array.isArray(data)) {
        const days = data.map((c: any) => c.day_number);
        setCheckins(days);
      }
    } catch (error) {
      console.error('Error loading checkins:', error);
    }
  };

  useEffect(() => {
    loadCheckins();
  }, [user]);

  const canCheckIn = checkins.length === 0 || !checkins.includes(new Date().getDate() % 7 || 7);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 pb-24">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'url(https://images.pexels.com/photos/1103970/pexels-photo-1103970.jpeg?auto=compress&cs=tinysrgb&w=1920)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="relative z-10 p-6">
        <div className="text-center mb-8 pt-4">
          <h1 className="text-4xl font-bold text-white mb-2">
            Welcome Back!
          </h1>
          <p className="text-blue-200 text-lg">
            {user?.first_name || 'User'}
          </p>
        </div>

        <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl p-6 mb-6 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white font-semibold">Your Balance</span>
            <Coins className="text-white" size={24} />
          </div>
          <div className="text-4xl font-bold text-white">
            {user?.points_balance?.toLocaleString() || 0}
          </div>
          <div className="text-white text-sm mt-1">Points</div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Calendar className="text-yellow-400" size={24} />
              <h2 className="text-2xl font-bold text-white">Daily Check-in</h2>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-6">
            {dailyRewards.map((reward, index) => {
              const day = index + 1;
              const isChecked = checkins.includes(day);
              const isCurrent = day === (checkins.length % 7) + 1;

              return (
                <div
                  key={day}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all duration-300 ${
                    isChecked
                      ? 'bg-gradient-to-br from-green-400 to-green-600 scale-105'
                      : isCurrent
                      ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 animate-pulse'
                      : 'bg-gray-700/50'
                  }`}
                >
                  <div className="text-white text-xs font-bold mb-1">Day {day}</div>
                  {isChecked ? (
                    <CheckCircle2 className="text-white" size={20} />
                  ) : (
                    <>
                      <Coins className="text-yellow-300" size={16} />
                      <div className="text-white text-xs font-semibold mt-1">
                        {reward}
                      </div>
                    </>
                  )}
                  {!isChecked && !isCurrent && (
                    <Lock className="absolute top-1 right-1 text-gray-500" size={12} />
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={handleCheckin}
            disabled={!canCheckIn || loading}
            className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 ${
              canCheckIn && !loading
                ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white hover:scale-105 shadow-lg'
                : 'bg-gray-600 text-gray-400 cursor-not-allowed'
            }`}
          >
            {loading ? 'Processing...' : canCheckIn ? 'Check In Now' : 'Already Checked In'}
          </button>

          {message && (
            <div
              className={`mt-4 p-3 rounded-lg text-center font-semibold ${
                message.includes('successful')
                  ? 'bg-green-500/20 text-green-200'
                  : 'bg-red-500/20 text-red-200'
              }`}
            >
              {message}
            </div>
          )}
        </div>

        <div className="mt-6 bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl">
          <h3 className="text-xl font-bold text-white mb-4">Quick Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-500/20 rounded-xl p-4">
              <div className="text-blue-200 text-sm">Total Referrals</div>
              <div className="text-white text-2xl font-bold mt-1">
                {user?.total_referrals || 0}
              </div>
            </div>
            <div className="bg-purple-500/20 rounded-xl p-4">
              <div className="text-purple-200 text-sm">USDT Balance</div>
              <div className="text-white text-2xl font-bold mt-1">
                ${Number(user?.usdt_balance || 0).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
