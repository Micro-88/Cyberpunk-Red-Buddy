import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import {
  CampaignCharacterRecord,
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
  joinCampaignByCodeRpc,
} from './campaignService';
import {
  fetchMyActiveCampaignCharacter,
  fetchPlayerCharactersByOwner,
  setActiveCampaignCharacterRpc,
  updateCampaignCharacterSheet,
} from './campaignCharacterService';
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
import {
  createDefaultDowntimeState,
  fetchCharacterDowntimeState,
} from './downtimeService';

interface CampaignContextType {
  campaigns: CampaignSummary[];
  activeCampaign: CampaignSummary | null;
  activeRole: CampaignRole | null;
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
  isLoadingDowntimeState: boolean;
  refreshActiveDowntimeState: () => Promise<void>;
  gmRosterInitialTab: 'player_characters' | 'npcs' | 'downtime';
  setGmRosterInitialTab: (tab: 'player_characters' | 'npcs' | 'downtime') => void;
  pendingFactionCreateCategory: 'faction' | 'organization' | null;
  setPendingFactionCreateCategory: (cat: 'faction' | 'organization' | null) => void;
  refreshCampaigns: () => Promise<void>;
  createCampaign: (name: string, description: string) => Promise<CreateCampaignResult>;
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

  const [activeCharacter, setActiveCharacter] = useState<CampaignCharacterRecord | null>(null);
  const [isLoadingActiveCharacter, setIsLoadingActiveCharacter] = useState<boolean>(false);
  const [isUpdatingActiveCharacter, setIsUpdatingActiveCharacter] = useState<boolean>(false);
  const [activeCharacterError, setActiveCharacterError] = useState<string | null>(null);
  const [activeDowntimeState, setActiveDowntimeState] =
    useState<CharacterDowntimeStateRecord | null>(null);
  const [isLoadingDowntimeState, setIsLoadingDowntimeState] = useState<boolean>(false);

  const [playerCharacters, setPlayerCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [isLoadingPlayerCharacters, setIsLoadingPlayerCharacters] = useState<boolean>(false);
  const [viewedCharacterId, setViewedCharacterId] = useState<string | null>(null);
  const [requestedSubmenuCharacterId, setRequestedSubmenuCharacterId] = useState<string | null>(null);
  const [databaseTopic, setDatabaseTopic] = useState<DatabaseTopicId>('rules-intro');
  const [gmRosterInitialTab, setGmRosterInitialTab] = useState<'player_characters' | 'npcs' | 'downtime'>('player_characters');
  const [pendingFactionCreateCategory, setPendingFactionCreateCategory] = useState<'faction' | 'organization' | null>(null);
  const [onboardingProgress, setOnboardingProgress] = useState<OnboardingStoredProgress>(() =>
    createDefaultOnboardingProgress()
  );

  const displayName = profileDisplayName || user?.username || 'OPERATIVE';

  const loadPlayerCharacters = useCallback(async () => {
    if (!user || user.isGuest || !activeCampaign) {
      setPlayerCharacters([]);
      setIsLoadingPlayerCharacters(false);
      return;
    }

    setIsLoadingPlayerCharacters(true);
    try {
      const res = await fetchPlayerCharactersByOwner(activeCampaign.id, user.id);
      if (res.error) {
        setPlayerCharacters([]);
      } else {
        setPlayerCharacters(res.characters);
      }
    } catch {
      setPlayerCharacters([]);
    } finally {
      setIsLoadingPlayerCharacters(false);
    }
  }, [user?.id, user?.isGuest, activeCampaign?.id]);

  useEffect(() => {
    setPlayerCharacters([]);
    setViewedCharacterId(null);
    setRequestedSubmenuCharacterId(null);
    loadPlayerCharacters();
  }, [loadPlayerCharacters]);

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

  const loadActiveCharacter = useCallback(async () => {
    if (!user || user.isGuest || !activeCampaign) {
      setActiveCharacter(null);
      setActiveCharacterError(null);
      setIsLoadingActiveCharacter(false);
      return;
    }

    setIsLoadingActiveCharacter(true);
    setActiveCharacterError(null);
    try {
      const res = await fetchMyActiveCampaignCharacter(activeCampaign.id, user.id);
      if (res.error) {
        setActiveCharacterError(res.error);
        setActiveCharacter(null);
      } else if (
        res.character &&
        activeCampaign.role === 'player' &&
        (res.character.characterType !== 'pc' || res.character.ownerUserId !== user.id)
      ) {
        // Guard: if a character was taken by the GM or transferred away, clear stale player active pointer
        setActiveCharacter(null);
        void setActiveCampaignCharacterRpc(activeCampaign.id, null);
      } else {
        setActiveCharacter(res.character);
      }
    } catch (err: unknown) {
      setActiveCharacterError(err instanceof Error ? err.message : 'Unable to retrieve active character.');
      setActiveCharacter(null);
    } finally {
      setIsLoadingActiveCharacter(false);
    }
  }, [user?.id, user?.isGuest, activeCampaign?.id, activeCampaign?.role]);

  // Clear and re-fetch active character strictly scoped to the newly selected campaign
  useEffect(() => {
    setActiveCharacter(null);
    setActiveCharacterError(null);
    loadActiveCharacter();
  }, [loadActiveCharacter]);

  const loadActiveDowntimeState = useCallback(async () => {
    if (
      !activeCampaign ||
      !activeCharacter ||
      activeCharacter.characterType !== 'pc'
    ) {
      setActiveDowntimeState(null);
      setIsLoadingDowntimeState(false);
      return;
    }

    setIsLoadingDowntimeState(true);
    try {
      const res = await fetchCharacterDowntimeState(activeCampaign.id, activeCharacter.id);
      setActiveDowntimeState(res.state);
    } catch {
      setActiveDowntimeState(createDefaultDowntimeState(activeCampaign.id, activeCharacter.id));
    } finally {
      setIsLoadingDowntimeState(false);
    }
  }, [activeCampaign?.id, activeCharacter?.id, activeCharacter?.characterType]);

  useEffect(() => {
    void loadActiveDowntimeState();
  }, [loadActiveDowntimeState]);

  const setActiveCharacterById = useCallback(
    async (characterId: string | null): Promise<{ success: boolean; error?: string }> => {
      if (!activeCampaign) {
        return { success: false, error: 'No active campaign selected.' };
      }
      if (!user || user.isGuest) {
        return { success: false, error: 'You must be signed in to set an active character.' };
      }

      setIsUpdatingActiveCharacter(true);
      setActiveCharacterError(null);
      try {
        const res = await setActiveCampaignCharacterRpc(activeCampaign.id, characterId);
        if (!res.success) {
          setActiveCharacterError(res.error || 'Failed to update active character.');
          return { success: false, error: res.error };
        }
        await loadActiveCharacter();
        return { success: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update active character.';
        setActiveCharacterError(msg);
        return { success: false, error: msg };
      } finally {
        setIsUpdatingActiveCharacter(false);
      }
    },
    [activeCampaign?.id, user?.id, user?.isGuest, loadActiveCharacter]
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
        setActiveCharacter(res.character);
        setPlayerCharacters((prev) =>
          prev.map((c) => (c.id === res.character!.id ? res.character! : c))
        );
      }
      return { success: true };
    },
    [activeCampaign?.id, activeCharacter]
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
    async (name: string, description: string): Promise<CreateCampaignResult> => {
      if (!user || user.isGuest) {
        return { error: 'Please sign in with a registered operative account to create a campaign.' };
      }
      const res = await createCampaignRpc(name, description, displayName);
      if (res.campaign) {
        await loadCampaignsForUser();
      }
      return res;
    },
    [user, displayName, loadCampaignsForUser]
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
      setActiveCharacter(null);
      setActiveCharacterError(null);
      setViewedCharacterId(null);
      setRequestedSubmenuCharacterId(null);
      setActiveDowntimeState(null);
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
    setActiveCharacter(null);
    setActiveCharacterError(null);
    setPlayerCharacters([]);
    setViewedCharacterId(null);
    setRequestedSubmenuCharacterId(null);
    setActiveDowntimeState(null);
    setActiveCampaign(null);
    if (user) {
      const storageKey = `${ACTIVE_CAMPAIGN_STORAGE_PREFIX}${user.id}`;
      localStorage.removeItem(storageKey);
      sessionStorage.removeItem(storageKey);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [user]);

  const playerAccessState = computePlayerAccessState(
    activeCampaign?.role ?? null,
    playerCharacters.length,
    activeCharacter?.id ?? null
  );

  return (
    <CampaignContext.Provider
      value={{
        campaigns,
        activeCampaign,
        activeRole: activeCampaign?.role ?? null,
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
        refreshActiveCharacter: loadActiveCharacter,
        setActiveCharacterById,
        updateActiveCharacterData,
        playerCharacters,
        isLoadingPlayerCharacters,
        refreshPlayerCharacters: loadPlayerCharacters,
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
        isLoadingDowntimeState,
        refreshActiveDowntimeState: loadActiveDowntimeState,
        gmRosterInitialTab,
        setGmRosterInitialTab,
        pendingFactionCreateCategory,
        setPendingFactionCreateCategory,
        refreshCampaigns,
        createCampaign,
        joinCampaign,
        enterCampaign,
        exitCampaign,
      }}
    >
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
