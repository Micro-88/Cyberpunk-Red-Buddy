export type TraumaTeamSubscriptionStatus =
  | 'active'
  | 'company_sponsored'
  | 'canceled'
  | 'payment_failed';

export interface CampaignTraumaTeamPlan {
  id: string;
  campaignId: string;
  planKey: string;
  name: string;
  monthlyPriceEb: number;
  responseTime: string;
  benefitsText: string;
  summary: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CharacterTraumaTeamSubscription {
  id: string;
  campaignId: string;
  characterId: string;
  planKey: string;
  planName: string;
  status: TraumaTeamSubscriptionStatus;
  monthlyPriceSnapshot: number;
  isCompanySponsored: boolean;
  sponsoredReason: string | null;
  startCycle: number;
  nextBillingCycle: number;
  lastBilledCycle: number | null;
  lastBillingResult: string | null;
  lastNotificationMessage: string | null;
  updatedAt: string | null;
}

export interface TraumaTeamNotificationRecord {
  id: string;
  campaignId: string;
  characterId: string;
  characterName: string;
  notificationType: 'billing_paid' | 'payment_failed' | 'canceled' | 'company_sponsored' | 'subscribed';
  message: string;
  cycleNumber: number;
  isRead: boolean;
  createdAt: string;
}

export interface TraumaTeamPlanInput {
  id?: string;
  planKey: string;
  name: string;
  monthlyPriceEb: number;
  responseTime: string;
  benefitsText: string;
  summary: string;
  sortOrder: number;
  isActive: boolean;
}
