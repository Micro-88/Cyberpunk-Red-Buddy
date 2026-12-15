import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import {
  clearUserPersistentCache,
  readCachedEntry,
  recordPerfEvent,
  writeCachedEntry,
} from '../cache/campaignCache';
import {
  invalidateCharacterCaches,
  invalidateMapCaches,
  invalidateMarketplaceCaches,
} from '../cache/cacheInvalidation';
import { useCampaignRealtimeSync } from '../cache/useCampaignRealtimeSync';
import {
  CampaignTourProgressRecord,
  fetchCampaignTourProgress,
  resetCampaignTourProgressRpc,
  saveCampaignTourProgressRpc,
} from './tourService';
import {
  CampaignCharacterRecord,
  CampaignEdition,
  CampaignRole,
  CampaignSummary,
  CreateCampaignResult,
  JoinCampaignResult,
} from '../../frontend/types/campaign';
import { CompleteCharacter } from '../../frontend/types/character';
import {
  createCampaignRpc,
  fetchUserCampaigns,
  fetchUserDisplayName,
  gmSetCampaignEditionRpc,
  joinCampaignByCodeRpc,
} from './campaignService';
import {
  fetchMyActiveCampaignCharacter,
  fetchPlayerCharactersByOwner,
  setActiveCampaignCharacterRpc,
  updateCampaignCharacterSheet,
} from './campaignCharacterService';
import { campaignQueryKeys } from './campaignQueryKeys';
import {
  DatabaseTopicId,
  OnboardingStoredProgress,
  PlayerAccessState,
  computePlayerAccessState,
  createDefaultOnboardingProgress,
  readOnboardingProgress,
  writeOnboardingProgress,
} from '../../frontend/utils/playerOnboarding';
import { CharacterDowntimeStateRecord } from '../../frontend/types/downtime';
import { fetchCharacterDowntimeState } from './downtimeService';

interface CampaignContextType {
  campaigns: CampaignSummary[];
  activeCampaign: CampaignSummary | null;
  activeRole: CampaignRole | null;
  activeEdition: CampaignEdition;
  displayName: string;
  isLoadingCampaigns: boolean;
  campaignsError: string | null;
  editingCharacter: CampaignCharacterRecord | null;
  setEditingCharacter: (character: CampaignCharacterRecord | null) => void;
  editingNpc: CampaignCharacterRecord | null;
  setEditingNpc: (npc: CampaignCharacterRecord | null) => void;
  activeCharacter: CampaignCharacterRecord | null;
  isLoadingActiveCharacter: boolean;
  isUpdatingActiveCharacter: boolean;
  activeCharacterError: string | null;
  refreshActiveCharacter: () => Promise<void>;
  setActiveCharacterById: (characterId: string | null) => Promise<{ success: boolean; error?: string }>;
  updateActiveCharacterData: (updatedData: CompleteCharacter) => Promise<{ success: boolean; error?: string }>;
  playerCharacters: CampaignCharacterRecord[];
  isLoadingPlayerCharacters: boolean;
  refreshPlayerCharacters: () => Promise<void>;
  viewedCharacterId: string | null;
  setViewedCharacterId: (characterId: string | null) => void;
  requestedSubmenuCharacterId: string | null;
  setRequestedSubmenuCharacterId: (characterId: string | null) => void;
  databaseTopic: DatabaseTopicId;
  setDatabaseTopic: (topic: DatabaseTopicId) => void;
  onboardingProgress: OnboardingStoredProgress;
  markLearnBasicsVisited: () => void;
  skipLearnBasics: () => void;
  markPrepareGearVisited: () => void;
  resetOnboardingProgress: () => void;
  playerAccessState: PlayerAccessState;
  activeDowntimeState: CharacterDowntimeStateRecord | null;
  activeDowntimeStateError: string | null;
  isLoadingDowntimeState: boolean;
  refreshActiveDowntimeState: () => Promise<void>;
  gmRosterInitialTab: 'player_characters' | 'npcs' | 'downtime' | 'ip_management';
  setGmRosterInitialTab: (tab: 'player_characters' | 'npcs' | 'downtime' | 'ip_management') => void;
  pendingFactionCreateCategory: 'faction' | 'organization' | null;
  setPendingFactionCreateCategory: (cat: 'faction' | 'organization' | null) => void;
  tourProgress: CampaignTourProgressRecord | null;
  isTourOpen: boolean;
  isTourLoading: boolean;
  openTour: () => void;
  closeTour: () => void;
  advanceTourStep: (nextStep: number, completedStep: number, totalSteps: number) => Promise<void>;
  skipAllTour: (currentStep: number) => Promise<void>;
  restartCampaignTour: () => Promise<void>;
  refreshCampaigns: () => Promise<void>;
  createCampaign: (
    name: string,
    description: string,
    edition?: CampaignEdition
  ) => Promise<CreateCampaignResult>;
  switchCampaignEdition: (
    edition: CampaignEdition
  ) => Promise<{ success: boolean; edition?: CampaignEdition; error?: string }>;
  joinCampaign: (joinCode: string) => Promise<JoinCampaignResult>;
  enterCampaign: (campaign: CampaignSummary) => void;
  exitCampaign: () => void;
}

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

const ACTIVE_CAMPAIGN_STORAGE_PREFIX = 'cpr_active_campaign_';

export const CampaignProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<CampaignSummary | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState<boolean>(false);
  const [campaignsError, setCampaignsError] = useState<string | null>(null);
  const [editingCharacter, setEditingCharacter] = useState<CampaignCharacterRecord | null>(null);

  const [isUpdatingActiveCharacter, setIsUpdatingActiveCharacter] = useState<boolean>(false);
  const [activeCharacterActionError, setActiveCharacterActionError] = useState<string | null>(null);

  const [viewedCharacterId, setViewedCharacterId] = useState<string | null>(null);
  const [requestedSubmenuCharacterId, setRequestedSubmenuCharacterId] = useState<string | null>(null);
  const [databaseTopic, setDatabaseTopic] = useState<DatabaseTopicId>('rules-intro');
  const [gmRosterInitialTab, setGmRosterInitialTab] = useState<
    'player_characters' | 'npcs' | 'downtime' | 'ip_management'
  >('player_characters');
  const [pendingFactionCreateCategory, setPendingFactionCreateCategory] = useState<'faction' | 'organization' | null>(null);
  const [onboardingProgress, setOnboardingProgress] = useState<OnboardingStoredProgress>(() =>
    createDefaultOnboardingProgress()
  );
  const [tourProgress, setTourProgress] = useState<CampaignTourProgressRecord | null>(null);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);
  const [isTourLoading, setIsTourLoading] = useState<boolean>(false);
  const autoPromptedTourKeyRef = useRef<string>('');

  const queryClient = useQueryClient();
  const queryUserId = user?.id ?? '';
  const queryCampaignId = activeCampaign?.id ?? '';
  const playerCharactersKey = campaignQueryKeys.playerCharacters(queryCampaignId, queryUserId);
  const activeCharacterKey = campaignQueryKeys.activeCharacter(
    queryCampaignId,
    queryUserId,
    activeCampaign?.role ?? ''
  );
  const previousUserIdRef = useRef<string | null>(user?.id ?? null);

  // Scoped Supabase Realtime cross-user cache invalidation inside active campaign
  useCampaignRealtimeSync(activeCampaign?.id, user?.id, user?.isGuest);

  // Hydrate React Query from IndexedDB snapshots before background revalidation
  useEffect(() => {
    if (!user || user.isGuest || !activeCampaign) return;
    let active = true;
    const role = activeCampaign.role;
    void Promise.all([
      readCachedEntry<CampaignCharacterRecord[]>(user.id, activeCampaign.id, 'player-characters', user.id, true),
      readCachedEntry<CampaignCharacterRecord | null>(user.id, activeCampaign.id, 'active-character', role, true),
    ]).then(([pcsEntry, activeEntry]) => {
      if (!active) return;
      if (pcsEntry.entry && queryClient.getQueryData(playerCharactersKey) === undefined) {
        queryClient.setQueryData(playerCharactersKey, pcsEntry.entry.data);
      }
      if (activeEntry.entry && queryClient.getQueryData(activeCharacterKey) === undefined) {
        queryClient.setQueryData(activeCharacterKey, activeEntry.entry.data);
      }
    });
    return () => {
      active = false;
    };
  }, [activeCampaign?.id, activeCampaign?.role, activeCharacterKey, playerCharactersKey, queryClient, user?.id, user?.isGuest]);

  const playerCharactersQuery = useQuery({
    queryKey: playerCharactersKey,
    enabled: Boolean(user && !user.isGuest && activeCampaign),
    staleTime: 30_000,
    retry: false,
    queryFn: async () => {
      if (!user || user.isGuest || !activeCampaign) return [];
      const t0 = performance.now();
      const res = await fetchPlayerCharactersByOwner(activeCampaign.id, user.id);
      recordPerfEvent('player-characters', 'fetch', performance.now() - t0);
      if (res.error) throw new Error(res.error);
      await writeCachedEntry(user.id, activeCampaign.id, 'player-characters', res.characters, 120_000, user.id);
      return res.characters;
    },
  });
  const playerCharacters = playerCharactersQuery.isError ? [] : playerCharactersQuery.data ?? [];
  const isLoadingPlayerCharacters = playerCharactersQuery.isLoading;

  const activeCharacterQuery = useQuery({
    queryKey: activeCharacterKey,
    enabled: Boolean(user && !user.isGuest && activeCampaign),
    staleTime: 15_000,
    retry: false,
    queryFn: async () => {
      if (!user || user.isGuest || !activeCampaign) return null;
      const t0 = performance.now();
      const res = await fetchMyActiveCampaignCharacter(activeCampaign.id, user.id);
      recordPerfEvent('active-character', 'fetch', performance.now() - t0);
      if (res.error) throw new Error(res.error);
      if (
        res.character &&
        activeCampaign.role === 'player' &&
        (res.character.characterType !== 'pc' || res.character.ownerUserId !== user.id)
      ) {
        const clearRes = await setActiveCampaignCharacterRpc(activeCampaign.id, null);
        if (!clearRes.success) {
          throw new Error(clearRes.error || 'Unable to clear the unavailable active character.');
        }
        await writeCachedEntry(user.id, activeCampaign.id, 'active-character', null, 120_000, activeCampaign.role);
        return null;
      }
      await writeCachedEntry(user.id, activeCampaign.id, 'active-character', res.character, 120_000, activeCampaign.role);
      return res.character;
    },
  });
  const activeCharacter = activeCharacterQuery.isError ? null : activeCharacterQuery.data ?? null;
  const isLoadingActiveCharacter = activeCharacterQuery.isLoading;
  const activeCharacterError =
    activeCharacterActionError ??
    (activeCharacterQuery.error instanceof Error ? activeCharacterQuery.error.message : null);

  const downtimeStateKey = campaignQueryKeys.downtimeState(
    queryCampaignId,
    activeCharacter?.id ?? '',
    queryUserId
  );
  const activeDowntimeQuery = useQuery({
    queryKey: downtimeStateKey,
    enabled: Boolean(activeCampaign && activeCharacter?.characterType === 'pc'),
    staleTime: 5_000,
    retry: false,
    queryFn: async () => {
      if (!activeCampaign || !activeCharacter || activeCharacter.characterType !== 'pc') {
        return null;
      }
      const res = await fetchCharacterDowntimeState(activeCampaign.id, activeCharacter.id);
      return res;
    },
  });
  const activeDowntimeState = activeDowntimeQuery.isError
    ? null
    : activeDowntimeQuery.data?.state ?? null;
  const activeDowntimeStateError =
    activeDowntimeQuery.data?.error ??
    (activeDowntimeQuery.error instanceof Error ? activeDowntimeQuery.error.message : null);
  const isLoadingDowntimeState = activeDowntimeQuery.isLoading;

  useEffect(() => {
    const currentUserId = user?.id ?? null;
    const previousUserId = previousUserIdRef.current;
    if (previousUserId && previousUserId !== currentUserId) {
      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[0] === 'campaign' && query.queryKey.includes(previousUserId),
      });
      void clearUserPersistentCache(previousUserId);
    }
    if (!currentUserId) {
      queryClient.clear();
      setIsTourOpen(false);
      setTourProgress(null);
      autoPromptedTourKeyRef.current = '';
    }
    previousUserIdRef.current = currentUserId;
  }, [queryClient, user?.id]);

  // Load persisted campaign tour progress per (user, campaign, role) and auto-open once on first campaign entry
  useEffect(() => {
    if (!activeCampaign || !user || user.isGuest) {
      setTourProgress(null);
      setIsTourOpen(false);
      setIsTourLoading(false);
      return;
    }

    let active = true;
    const roleType = activeCampaign.role;
    const scopeKey = `${user.id}:${activeCampaign.id}:${roleType}`;
    setIsTourLoading(true);
    void fetchCampaignTourProgress(activeCampaign.id, user.id, roleType)
      .then((record) => {
        if (!active) return;
        setTourProgress(record);
        setIsTourLoading(false);
        if (!record.isCompleted && !record.skipped && autoPromptedTourKeyRef.current !== scopeKey) {
          autoPromptedTourKeyRef.current = scopeKey;
          setIsTourOpen(true);
        }
      })
      .catch(() => {
        if (active) setIsTourLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCampaign?.id, activeCampaign?.role, user?.id, user?.isGuest]);

  const openTour = useCallback(() => {
    if (!activeCampaign || !user || user.isGuest) return;
    setIsTourOpen(true);
  }, [activeCampaign, user]);

  const closeTour = useCallback(() => {
    setIsTourOpen(false);
  }, []);

  const advanceTourStep = useCallback(
    async (nextStep: number, completedStep: number, totalSteps: number) => {
      if (!activeCampaign || !user || user.isGuest) return;
      const isDone = nextStep >= totalSteps;
      const clampedStep = isDone ? Math.max(0, totalSteps - 1) : Math.max(0, nextStep);
      const saved = await saveCampaignTourProgressRpc({
        campaignId: activeCampaign.id,
        userId: user.id,
        roleType: activeCampaign.role,
        currentStep: clampedStep,
        completedStep,
        isCompleted: isDone,
        skipped: false,
      });
      setTourProgress(saved);
      if (isDone) {
        setIsTourOpen(false);
      }
    },
    [activeCampaign, user]
  );

  const skipAllTour = useCallback(
    async (currentStep: number) => {
      setIsTourOpen(false);
      if (!activeCampaign || !user || user.isGuest) return;
      const saved = await saveCampaignTourProgressRpc({
        campaignId: activeCampaign.id,
        userId: user.id,
        roleType: activeCampaign.role,
        currentStep: Math.max(0, currentStep),
        completedStep: null,
        isCompleted: true,
        skipped: true,
      });
      setTourProgress(saved);
    },
    [activeCampaign, user]
  );

  const restartCampaignTour = useCallback(async () => {
    if (!activeCampaign || !user || user.isGuest) return;
    const reset = await resetCampaignTourProgressRpc(activeCampaign.id, user.id, activeCampaign.role);
    setTourProgress(reset);
    autoPromptedTourKeyRef.current = `${user.id}:${activeCampaign.id}:${activeCampaign.role}`;
    setIsTourOpen(true);
  }, [activeCampaign, user]);

  const displayName = profileDisplayName || user?.username || 'OPERATIVE';

  useEffect(() => {
    setViewedCharacterId(null);
    setRequestedSubmenuCharacterId(null);
  }, [user?.id, user?.isGuest, activeCampaign?.id]);

  const refreshPlayerCharacters = useCallback(async () => {
    await playerCharactersQuery.refetch();
  }, [playerCharactersQuery.refetch]);

  // Sync per-campaign onboarding checklist state from localStorage
  useEffect(() => {
    if (!activeCampaign || !user) {
      setOnboardingProgress(createDefaultOnboardingProgress());
      return;
    }
    setOnboardingProgress(readOnboardingProgress(activeCampaign.id, user.id));
  }, [activeCampaign?.id, user?.id]);

  const updateStoredOnboarding = useCallback(
    (updater: (prev: OnboardingStoredProgress) => OnboardingStoredProgress) => {
      setOnboardingProgress((prev) => {
        const next = updater(prev);
        if (activeCampaign && user) {
          writeOnboardingProgress(activeCampaign.id, user.id, next);
        }
        return next;
      });
    },
    [activeCampaign?.id, user?.id]
  );

  const markLearnBasicsVisited = useCallback(() => {
    updateStoredOnboarding((prev) =>
      prev.learnBasicsVisited ? prev : { ...prev, learnBasicsVisited: true }
    );
  }, [updateStoredOnboarding]);

  const skipLearnBasics = useCallback(() => {
    updateStoredOnboarding((prev) =>
      prev.learnBasicsSkipped ? prev : { ...prev, learnBasicsSkipped: true }
    );
  }, [updateStoredOnboarding]);

  const markPrepareGearVisited = useCallback(() => {
    updateStoredOnboarding((prev) =>
      prev.prepareGearVisited ? prev : { ...prev, prepareGearVisited: true }
    );
  }, [updateStoredOnboarding]);

  const resetOnboardingProgress = useCallback(() => {
    const fresh = createDefaultOnboardingProgress();
    setOnboardingProgress(fresh);
    if (activeCampaign && user) {
      writeOnboardingProgress(activeCampaign.id, user.id, fresh);
    }
  }, [activeCampaign?.id, user?.id]);

  const refreshActiveCharacter = useCallback(async () => {
    setActiveCharacterActionError(null);
    await activeCharacterQuery.refetch();
  }, [activeCharacterQuery.refetch]);

  const refreshActiveDowntimeState = useCallback(async () => {
    await activeDowntimeQuery.refetch();
  }, [activeDowntimeQuery.refetch]);

  const setActiveCharacterById = useCallback(
    async (characterId: string | null): Promise<{ success: boolean; error?: string }> => {
      if (!activeCampaign) {
        return { success: false, error: 'No active campaign selected.' };
      }
      if (!user || user.isGuest) {
        return { success: false, error: 'You must be signed in to set an active character.' };
      }

      setIsUpdatingActiveCharacter(true);
      setActiveCharacterActionError(null);
      try {
        const res = await setActiveCampaignCharacterRpc(activeCampaign.id, characterId);
        if (!res.success) {
          setActiveCharacterActionError(res.error || 'Failed to update active character.');
          return { success: false, error: res.error };
        }
        await activeCharacterQuery.refetch();
        await invalidateCharacterCaches(activeCampaign.id, characterId);
        return { success: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update active character.';
        setActiveCharacterActionError(msg);
        return { success: false, error: msg };
      } finally {
        setIsUpdatingActiveCharacter(false);
      }
    },
    [activeCampaign?.id, user?.id, user?.isGuest, activeCharacterQuery.refetch]
  );

  const updateActiveCharacterData = useCallback(
    async (updatedData: CompleteCharacter): Promise<{ success: boolean; error?: string }> => {
      if (!activeCampaign || !activeCharacter) {
        return { success: false, error: 'No active character selected.' };
      }

      const res = await updateCampaignCharacterSheet(
        activeCampaign.id,
        activeCharacter.id,
        updatedData
      );
      if (res.error) {
        return { success: false, error: res.error };
      }
      if (res.character) {
        const updatedCharacter = res.character;
        queryClient.setQueryData(activeCharacterKey, updatedCharacter);
        queryClient.setQueryData<CampaignCharacterRecord[]>(
          playerCharactersKey,
          (previousCharacters) =>
            previousCharacters?.map((character) =>
              character.id === updatedCharacter.id ? updatedCharacter : character
            )
        );
        await writeCachedEntry(
          user?.id ?? '',
          activeCampaign.id,
          'active-character',
          updatedCharacter,
          120_000,
          activeCampaign.role
        );
        await invalidateCharacterCaches(activeCampaign.id, updatedCharacter.id);
      }
      return { success: true };
    },
    [activeCampaign?.id, activeCharacter, activeCharacterKey, playerCharactersKey, queryClient]
  );

  const loadCampaignsForUser = useCallback(async () => {
    if (!user) {
      setCampaigns([]);
      setActiveCampaign(null);
      setProfileDisplayName(null);
      setCampaignsError(null);
      setIsLoadingCampaigns(false);
      return;
    }

    if (user.isGuest) {
      setCampaigns([]);
      setActiveCampaign(null);
      setProfileDisplayName(user.username);
      setCampaignsError(null);
      setIsLoadingCampaigns(false);
      return;
    }

    setIsLoadingCampaigns(true);
    setCampaignsError(null);

    try {
      const resolvedName = await fetchUserDisplayName(user.id);
      if (resolvedName) {
        setProfileDisplayName(resolvedName);
      }

      const result = await fetchUserCampaigns(user.id, resolvedName || user.username);
      if (result.error) {
        setCampaignsError(result.error);
        setCampaigns([]);
      } else {
        setCampaigns(result.campaigns);

        // Keep activeCampaign synced with latest DB state or restore verified persistent selection across refreshes/re-logins
        const storageKey = `${ACTIVE_CAMPAIGN_STORAGE_PREFIX}${user.id}`;
        const savedCampaignId =
          localStorage.getItem(storageKey) || sessionStorage.getItem(storageKey);

        setActiveCampaign((prev) => {
          const targetId = prev?.id || savedCampaignId;
          if (!targetId) return null;
          const matched = result.campaigns.find((c) => c.id === targetId) || null;
          if (!matched) {
            localStorage.removeItem(storageKey);
            sessionStorage.removeItem(storageKey);
          }
          return matched;
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load campaigns.';
      setCampaignsError(msg);
    } finally {
      setIsLoadingCampaigns(false);
    }
  }, [user]);

  useEffect(() => {
    loadCampaignsForUser();
  }, [loadCampaignsForUser]);

  const refreshCampaigns = useCallback(async () => {
    await loadCampaignsForUser();
  }, [loadCampaignsForUser]);

  const createCampaign = useCallback(
    async (
      name: string,
      description: string,
      edition: CampaignEdition = 'cyberpunk_red_2040s'
    ): Promise<CreateCampaignResult> => {
      if (!user || user.isGuest) {
        return { error: 'Please sign in with a registered operative account to create a campaign.' };
      }
      const res = await createCampaignRpc(name, description, displayName, edition);
      if (res.campaign) {
        await loadCampaignsForUser();
      }
      return res;
    },
    [user, displayName, loadCampaignsForUser]
  );

  const switchCampaignEdition = useCallback(
    async (
      edition: CampaignEdition
    ): Promise<{ success: boolean; edition?: CampaignEdition; error?: string }> => {
      if (!activeCampaign) {
        return { success: false, error: 'No active campaign selected.' };
      }
      if (activeCampaign.role !== 'gm') {
        return { success: false, error: 'Only the campaign GM can switch campaign editions.' };
      }
      const res = await gmSetCampaignEditionRpc(activeCampaign.id, edition);
      if (!res.success || !res.edition) {
        return res;
      }
      const nextEdition = res.edition;
      setActiveCampaign((prev) => (prev ? { ...prev, edition: nextEdition } : prev));
      setCampaigns((prev) =>
        prev.map((c) => (c.id === activeCampaign.id ? { ...c, edition: nextEdition } : c))
      );
      await Promise.all([
        invalidateMapCaches(activeCampaign.id),
        invalidateMarketplaceCaches(activeCampaign.id),
      ]);
      return { success: true, edition: nextEdition };
    },
    [activeCampaign]
  );

  const joinCampaign = useCallback(
    async (joinCode: string): Promise<JoinCampaignResult> => {
      if (!user || user.isGuest) {
        return {
          success: false,
          error: 'Please sign in with a registered operative account to join a campaign.',
        };
      }
      const res = await joinCampaignByCodeRpc(joinCode);
      if (res.success) {
        await loadCampaignsForUser();
      }
      return res;
    },
    [user, loadCampaignsForUser]
  );

  const enterCampaign = useCallback(
    (campaign: CampaignSummary) => {
      setEditingCharacter(null);
      setActiveCharacterActionError(null);
      setViewedCharacterId(null);
      setRequestedSubmenuCharacterId(null);
      setActiveCampaign(campaign);
      if (user) {
        const storageKey = `${ACTIVE_CAMPAIGN_STORAGE_PREFIX}${user.id}`;
        localStorage.setItem(storageKey, campaign.id);
        sessionStorage.setItem(storageKey, campaign.id);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const exitCampaign = useCallback(() => {
    setEditingCharacter(null);
    setActiveCharacterActionError(null);
    setViewedCharacterId(null);
    setRequestedSubmenuCharacterId(null);
    setActiveCampaign(null);
    if (user) {
      const storageKey = `${ACTIVE_CAMPAIGN_STORAGE_PREFIX}${user.id}`;
      localStorage.removeItem(storageKey);
      sessionStorage.removeItem(storageKey);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [user]);

  const playerAccessState = useMemo(
    () =>
      computePlayerAccessState(
        activeCampaign?.role ?? null,
        playerCharacters.length,
        activeCharacter?.id ?? null
      ),
    [activeCampaign?.role, playerCharacters.length, activeCharacter?.id]
  );

  const campaignContextValue = useMemo<CampaignContextType>(
    () => ({
      campaigns,
      activeCampaign,
      activeRole: activeCampaign?.role ?? null,
      activeEdition: activeCampaign?.edition ?? 'cyberpunk_red_2040s',
      displayName,
      isLoadingCampaigns,
      campaignsError,
      editingCharacter,
      setEditingCharacter,
      editingNpc: editingCharacter,
      setEditingNpc: setEditingCharacter,
      activeCharacter,
      isLoadingActiveCharacter,
      isUpdatingActiveCharacter,
      activeCharacterError,
      refreshActiveCharacter,
      setActiveCharacterById,
      updateActiveCharacterData,
      playerCharacters,
      isLoadingPlayerCharacters,
      refreshPlayerCharacters,
      viewedCharacterId,
      setViewedCharacterId,
      requestedSubmenuCharacterId,
      setRequestedSubmenuCharacterId,
      databaseTopic,
      setDatabaseTopic,
      onboardingProgress,
      markLearnBasicsVisited,
      skipLearnBasics,
      markPrepareGearVisited,
      resetOnboardingProgress,
      playerAccessState,
      activeDowntimeState,
      activeDowntimeStateError,
      isLoadingDowntimeState,
      refreshActiveDowntimeState,
      gmRosterInitialTab,
      setGmRosterInitialTab,
      pendingFactionCreateCategory,
      setPendingFactionCreateCategory,
      tourProgress,
      isTourOpen,
      isTourLoading,
      openTour,
      closeTour,
      advanceTourStep,
      skipAllTour,
      restartCampaignTour,
      refreshCampaigns,
      createCampaign,
      switchCampaignEdition,
      joinCampaign,
      enterCampaign,
      exitCampaign,
    }),
    [
      campaigns,
      activeCampaign,
      displayName,
      isLoadingCampaigns,
      campaignsError,
      editingCharacter,
      activeCharacter,
      isLoadingActiveCharacter,
      isUpdatingActiveCharacter,
      activeCharacterError,
      refreshActiveCharacter,
      setActiveCharacterById,
      updateActiveCharacterData,
      playerCharacters,
      isLoadingPlayerCharacters,
      refreshPlayerCharacters,
      viewedCharacterId,
      requestedSubmenuCharacterId,
      databaseTopic,
      onboardingProgress,
      markLearnBasicsVisited,
      skipLearnBasics,
      markPrepareGearVisited,
      resetOnboardingProgress,
      playerAccessState,
      activeDowntimeState,
      activeDowntimeStateError,
      isLoadingDowntimeState,
      refreshActiveDowntimeState,
      gmRosterInitialTab,
      pendingFactionCreateCategory,
      tourProgress,
      isTourOpen,
      isTourLoading,
      openTour,
      closeTour,
      advanceTourStep,
      skipAllTour,
      restartCampaignTour,
      refreshCampaigns,
      createCampaign,
      switchCampaignEdition,
      joinCampaign,
      enterCampaign,
      exitCampaign,
    ]
  );

  return (
    <CampaignContext.Provider value={campaignContextValue}>
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaign = (): CampaignContextType => {
  const context = useContext(CampaignContext);
  if (!context) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return context;
};
