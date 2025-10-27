import { useState } from 'react';
import { Wallet, ArrowUpRight, Coins, DollarSign, ExternalLink } from 'lucide-react';
import { TonConnectButton, useTonWallet, useTonAddress } from '@tonconnect/ui-react';
import { useApp } from '../context/AppContext';
import { API_URL, supabase } from '../lib/supabase';

export const WalletPage = () => {
  const { user, refreshUser } = useApp();
  const wallet = useTonWallet();
  const address = useTonAddress();
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleConnectWallet = async () => {
    if (address && user && address !== user.ton_wallet_address) {
      await supabase
        .from('users')
        .update({ ton_wallet_address: address })
        .eq('id', user.id);
      await refreshUser();
    }
  };

  const handleWithdraw = async () => {
    if (!user || !address || loading) return;

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount < 5) {
      setMessage('Minimum withdrawal amount is 5 USDT');
      return;
    }

    if (amount > Number(user.usdt_balance)) {
      setMessage('Insufficient balance');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          amount,
          currency: 'USDT',
          walletAddress: address,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Withdrawal request submitted successfully!');
        setWithdrawAmount('');
        await refreshUser();
      } else {
        setMessage(data.error || 'Withdrawal failed');
      }
    } catch (error) {
      setMessage('Failed to process withdrawal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (wallet && address && user && address !== user.ton_wallet_address) {
    handleConnectWallet();
  }

  const pointsToUSDT = (user?.points_balance || 0) / 10000;

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-900 via-blue-900 to-indigo-900 pb-24 p-6">
      <div className="pt-4">
        <h1 className="text-4xl font-bold text-white mb-2">Wallet</h1>
        <p className="text-cyan-200 mb-6">Manage your funds and withdraw</p>

        <div className="mb-6">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-white/80 text-sm">TON Wallet Connection</span>
              <Wallet className="text-blue-400" size={20} />
            </div>
            <TonConnectButton className="w-full" />
            {address && (
              <div className="mt-3 bg-green-500/10 border border-green-500/30 rounded-xl p-3">
                <div className="text-green-200 text-xs mb-1">Connected Address</div>
                <div className="text-white text-sm font-mono break-all">{address}</div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Coins className="text-white" size={24} />
                <span className="text-white font-semibold">Points Balance</span>
              </div>
            </div>
            <div className="text-4xl font-bold text-white mb-1">
              {user?.points_balance?.toLocaleString() || 0}
            </div>
            <div className="text-white/80 text-sm">
              = ${pointsToUSDT.toFixed(2)} USDT (10,000 pts = $1)
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-400 to-teal-500 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <DollarSign className="text-white" size={24} />
                <span className="text-white font-semibold">USDT Balance</span>
              </div>
            </div>
            <div className="text-4xl font-bold text-white">
              ${Number(user?.usdt_balance || 0).toFixed(2)}
            </div>
            <div className="text-white/80 text-sm">Available for withdrawal</div>
          </div>
        </div>

        {address ? (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl mb-6">
            <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
              <ArrowUpRight className="text-green-400" />
              Withdraw USDT
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-white/80 text-sm mb-2 block">Amount (USDT)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="Minimum 5 USDT"
                    className="w-full bg-gray-800/50 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    step="0.01"
                    min="5"
                  />
                  <button
                    onClick={() => setWithdrawAmount(user?.usdt_balance?.toString() || '0')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-500 text-white px-3 py-1 rounded-lg text-sm font-semibold"
                  >
                    Max
                  </button>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3">
                <p className="text-blue-200 text-sm">
                  Withdrawals are processed within 24 hours. Minimum amount: 5 USDT
                </p>
              </div>

              <button
                onClick={handleWithdraw}
                disabled={loading || !withdrawAmount || parseFloat(withdrawAmount) < 5}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 ${
                  loading || !withdrawAmount || parseFloat(withdrawAmount) < 5
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-green-500 to-teal-500 text-white hover:scale-105 shadow-lg'
                }`}
              >
                {loading ? 'Processing...' : 'Withdraw'}
              </button>

              {message && (
                <div
                  className={`p-3 rounded-lg text-center font-semibold ${
                    message.includes('successfully')
                      ? 'bg-green-500/20 text-green-200'
                      : 'bg-red-500/20 text-red-200'
                  }`}
                >
                  {message}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-yellow-500/10 backdrop-blur-md border border-yellow-500/30 rounded-3xl p-6 shadow-2xl mb-6">
            <div className="text-center">
              <Wallet className="text-yellow-400 mx-auto mb-3" size={48} />
              <h3 className="text-white font-bold text-xl mb-2">Connect Your Wallet</h3>
              <p className="text-yellow-200 text-sm">
                Connect your TON wallet to enable withdrawals and manage your funds
              </p>
            </div>
          </div>
        )}

        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl">
          <h3 className="text-white font-bold text-lg mb-4">How to Earn USDT</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                1
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Complete Tasks</h4>
                <p className="text-gray-300 text-sm">
                  Earn points by completing tasks in the Earn section
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                2
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Points Convert to USDT</h4>
                <p className="text-gray-300 text-sm">
                  10,000 points = $1 USDT (conversion happens automatically)
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-pink-500 to-red-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                3
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Withdraw Anytime</h4>
                <p className="text-gray-300 text-sm">
                  Withdraw your USDT to your TON wallet (minimum $5)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
