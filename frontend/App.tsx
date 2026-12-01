import React from 'react';
import { AuthProvider } from '../backend/auth/AuthContext';
import { CampaignProvider } from '../backend/campaigns/CampaignContext';
import { AppRouter } from './router/AppRouter';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CampaignProvider>
        <AppRouter />
      </CampaignProvider>
    </AuthProvider>
  );
};

export default App;
