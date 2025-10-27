import { useState } from 'react';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navigation } from './components/Navigation';
import { HomePage } from './pages/HomePage';
import { EarnPage } from './pages/EarnPage';
import { ReferralPage } from './pages/ReferralPage';
import { WalletPage } from './pages/WalletPage';

const manifestUrl = 'https://raw.githubusercontent.com/ton-connect/demo-dapp-with-react-ui/master/public/tonconnect-manifest.json';

function AppContent() {
  const [activeTab, setActiveTab] = useState('home');
  const { user, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-xl font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-orange-900 to-yellow-900 flex items-center justify-center p-6">
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 text-center">
          <h2 className="text-white text-2xl font-bold mb-4">Error Loading User</h2>
          <p className="text-gray-200">Please restart the application</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {activeTab === 'home' && <HomePage />}
      {activeTab === 'earn' && <EarnPage />}
      {activeTab === 'referral' && <ReferralPage />}
      {activeTab === 'wallet' && <WalletPage />}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}

function App() {
  return (
    <TonConnectUIProvider manifestUrl={manifestUrl}>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </TonConnectUIProvider>
  );
}

export default App;
