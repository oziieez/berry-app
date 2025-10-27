import { useState, useEffect } from 'react';
import { Users, Copy, Check, Gift, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ReferralEarning {
  id: string;
  points_earned: number;
  source_action: string;
  created_at: string;
}

export const ReferralPage = () => {
  const { user } = useApp();
  const [copied, setCopied] = useState(false);
  const [earnings, setEarnings] = useState<ReferralEarning[]>([]);
  const [totalEarnings, setTotalEarnings] = useState(0);

  const referralLink = `https://t.me/your_bot?start=${user?.referral_code}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadEarnings = async () => {
    if (!user) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/referral_earnings?referrer_id=eq.${user.id}&order=created_at.desc`,
        {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        }
      );

      const data = await response.json();
      if (Array.isArray(data)) {
        setEarnings(data);
        const total = data.reduce((sum, e) => sum + e.points_earned, 0);
        setTotalEarnings(total);
      }
    } catch (error) {
      console.error('Error loading earnings:', error);
    }
  };

  useEffect(() => {
    loadEarnings();
  }, [user]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-teal-900 to-blue-900 pb-24 p-6">
      <div className="pt-4">
        <h1 className="text-4xl font-bold text-white mb-2">Referral Program</h1>
        <p className="text-green-200 mb-6">Invite friends and earn 10% commission</p>

        <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl p-6 mb-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Gift className="text-white" size={28} />
              <h2 className="text-white font-bold text-xl">Your Referral Stats</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4">
              <div className="text-white/80 text-sm mb-1">Total Referrals</div>
              <div className="text-white text-3xl font-bold">
                {user?.total_referrals || 0}
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4">
              <div className="text-white/80 text-sm mb-1">Total Earned</div>
              <div className="text-white text-3xl font-bold">
                {totalEarnings.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 mb-6 shadow-2xl">
          <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
            <Users className="text-blue-400" />
            Your Referral Link
          </h3>
          <div className="bg-gray-800/50 rounded-xl p-4 mb-4">
            <p className="text-gray-300 text-sm mb-3 break-all">{referralLink}</p>
            <button
              onClick={handleCopy}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:scale-105 transition-all duration-300"
            >
              {copied ? (
                <>
                  <Check size={20} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={20} />
                  Copy Link
                </>
              )}
            </button>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
            <p className="text-blue-200 text-sm">
              Share this link with your friends. When they complete tasks, you'll automatically
              earn 10% of their rewards!
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl mb-6">
          <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
            <TrendingUp className="text-green-400" />
            How It Works
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                1
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Share Your Link</h4>
                <p className="text-gray-300 text-sm">
                  Copy and share your unique referral link with friends
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                2
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">They Join & Earn</h4>
                <p className="text-gray-300 text-sm">
                  When your friends complete tasks and earn points
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-pink-500 to-red-500 rounded-full flex items-center justify-center text-white font-bold">
                3
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">You Get 10% Commission</h4>
                <p className="text-gray-300 text-sm">
                  Automatically receive 10% of their task rewards
                </p>
              </div>
            </div>
          </div>
        </div>

        {earnings.length > 0 && (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl">
            <h3 className="text-white font-bold text-lg mb-4">Recent Earnings</h3>
            <div className="space-y-2">
              {earnings.slice(0, 10).map((earning) => (
                <div
                  key={earning.id}
                  className="bg-gray-800/50 rounded-xl p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="text-white font-semibold">
                      +{earning.points_earned} points
                    </div>
                    <div className="text-gray-400 text-xs">
                      {new Date(earning.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-green-400 text-sm font-semibold">10% Commission</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
