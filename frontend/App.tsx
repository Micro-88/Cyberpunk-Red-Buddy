import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../backend/auth/AuthContext';
import { CampaignProvider } from '../backend/campaigns/CampaignContext';
import { campaignQueryClient } from '../backend/campaigns/campaignQueryClient';
import { AppRouter } from './router/AppRouter';

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={campaignQueryClient}>
      <AuthProvider>
        <CampaignProvider>
          <AppRouter />
        </CampaignProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
