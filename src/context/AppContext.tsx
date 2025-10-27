import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { API_URL } from '../lib/supabase';
import { getTelegramUser, initTelegramWebApp } from '../lib/telegram';

interface User {
  id: string;
  telegram_id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  points_balance: number;
  usdt_balance: number;
  ton_wallet_address?: string;
  referral_code: string;
  total_referrals: number;
}

interface AppContextType {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const initUser = async () => {
    try {
      const { user: telegramUser, referralCode } = getTelegramUser();

      if (!telegramUser) {
        throw new Error('No Telegram user data');
      }

      const response = await fetch(`${API_URL}/init-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          telegramId: telegramUser.id,
          username: telegramUser.username,
          firstName: telegramUser.first_name,
          lastName: telegramUser.last_name,
          referralCode,
        }),
      });

      const data = await response.json();
      if (data.user) {
        setUser(data.user);
      }
    } catch (error) {
      console.error('Error initializing user:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    if (user) {
      const { user: telegramUser } = getTelegramUser();
      const response = await fetch(`${API_URL}/init-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          telegramId: telegramUser?.id,
          username: telegramUser?.username,
          firstName: telegramUser?.first_name,
          lastName: telegramUser?.last_name,
        }),
      });

      const data = await response.json();
      if (data.user) {
        setUser(data.user);
      }
    }
  };

  useEffect(() => {
    initTelegramWebApp();
    initUser();
  }, []);

  return (
    <AppContext.Provider value={{ user, loading, refreshUser }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
