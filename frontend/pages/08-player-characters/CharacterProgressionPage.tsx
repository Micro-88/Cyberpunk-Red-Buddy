import React, { useEffect, useMemo, useState } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  acquireRole,
  fetchCharacterProgression,
  fetchProgressionTransactions,
  purchaseRoleRank,
  purchaseSkillRank,
} from '../../../backend/campaigns/characterProgressionService';
import { CYBERPUNK_ROLES } from '../02-character-creator/characterRulesData';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { useCyberAudio } from '../../audio/useCyberAudio';
import {
  canAcquireAnotherRole,
  getRoleImprovementCost,
  getSkillImprovementCost,
  getUnacquiredRoles,
  MAX_PROGRESSION_RANK,
} from '../../utils/characterProgressionRules';
import {
  CharacterProgression,
  ProgressionRewardCategory,
  ProgressionRole,
  ProgressionTransaction,
} from '../../types/progression';
import './CharacterProgressionPage.css';

interface CharacterProgressionPageProps {
  onNavigate: (routeId: string) => void;
}

type ProgressionTab = 'skills' | 'roles' | 'multiclass' | 'history';
type SkillFilter = 'all' | 'standard' | 'difficult';

const TABS: Array<{ id: ProgressionTab; label: string }> = [
  { id: 'skills', label: 'SKILL PROGRESSION' },
  { id: 'roles', label: 'ROLE PROGRESSION' },
  { id: 'multiclass', label: 'MULTICLASSING' },
  { id: 'history', label: 'IP HISTORY' },
];

const CATEGORY_LABELS: Record<ProgressionRewardCategory, string> = {
  mission_completion: 'Mission Completion',
  combat_contribution: 'Combat Contribution',
  social_contribution: 'Social Contribution',
  exploration: 'Exploration',
  roleplaying: 'Roleplaying',
  custom_gm_reward: 'Custom GM Reward',
};

function sortedRoles(roles: Record<string, ProgressionRole>): ProgressionRole[] {
  return Object.values(roles).sort((a, b) => a.acquisitionOrder - b.acquisitionOrder);
}

function formatTransactionType(type: ProgressionTransaction['transactionType']): string {
  switch (type) {
    case 'opening_balance':
      return 'Opening Balance';
    case 'ip_reward':
      return 'IP Reward';
    case 'skill_improvement':
      return 'Skill Improvement';
    case 'role_ability_improvement':
      return 'Role Ability Improvement';
    case 'multiclassing':
      return 'Multiclassing';
    case 'gm_adjustment':
      return 'GM Adjustment';
  }
}

export const CharacterProgressionPage: React.FC<CharacterProgressionPageProps> = ({
  onNavigate,
}) => {
  const {
    activeCampaign,
    playerCharacters,
    activeCharacter,
    viewedCharacterId,
    setViewedCharacterId,
    refreshActiveCharacter,
    refreshPlayerCharacters,
  } = useCampaign();
  const { playClickSfx, playHoverSfx } = useCyberAudio();
  const initialCharacterId =
    viewedCharacterId ||
    activeCharacter?.id ||
    playerCharacters[0]?.id ||
    '';
  const [selectedCharacterId, setSelectedCharacterId] = useState(initialCharacterId);
  const [progression, setProgression] = useState<CharacterProgression | null>(null);
  const [transactions, setTransactions] = useState<ProgressionTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<ProgressionTab>('skills');
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('all');
  const [skillSearch, setSkillSearch] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const preferredCharacter =
      playerCharacters.find((character) => character.id === viewedCharacterId) ||
      playerCharacters.find((character) => character.id === activeCharacter?.id) ||
      playerCharacters[0];
    setSelectedCharacterId(preferredCharacter?.id ?? '');
  }, [activeCampaign?.id, viewedCharacterId, activeCharacter?.id, playerCharacters]);

  const selectedCharacter = playerCharacters.find(
    (character) => character.id === selectedCharacterId
  ) || null;
  const roleRecords = useMemo(
    () => sortedRoles(progression?.roleRanks ?? {}),
    [progression?.roleRanks]
  );
  const availableRoles = useMemo(
    () => getUnacquiredRoles(roleRecords),
    [roleRecords]
  );

  useEffect(() => {
    let isCurrent = true;
    if (!activeCampaign || !selectedCharacterId) {
      setProgression(null);
      setTransactions([]);
      setErrorMessage(
        playerCharacters.length === 0
          ? 'No player characters are available in this campaign.'
          : null
      );
      return () => {
        isCurrent = false;
      };
    }

    setIsLoading(true);
    setProgression(null);
    setTransactions([]);
    setErrorMessage(null);

    const loadProgression = async () => {
      try {
        const [progressionResult, historyResult] = await Promise.all([
          fetchCharacterProgression(activeCampaign.id, selectedCharacterId),
          fetchProgressionTransactions(activeCampaign.id, selectedCharacterId),
        ]);
        if (!isCurrent) return;
        if (progressionResult.error) {
          setErrorMessage(progressionResult.error);
        } else {
          setProgression(progressionResult.progression ?? null);
        }
        if (historyResult.error) {
          setErrorMessage((current) =>
            current ? `${current} ${historyResult.error}` : historyResult.error ?? null
          );
        } else {
          setTransactions(historyResult.transactions);
        }
      } catch (error: unknown) {
        if (isCurrent) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load character progression.'
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    void loadProgression();

    return () => {
      isCurrent = false;
    };
  }, [activeCampaign?.id, selectedCharacterId, playerCharacters.length, refreshVersion]);

  useEffect(() => {
    if (!selectedRoleId && availableRoles.length > 0) {
      setSelectedRoleId(availableRoles[0].id);
    } else if (selectedRoleId && !availableRoles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId(availableRoles[0]?.id ?? '');
    }
  }, [availableRoles, selectedRoleId]);

  const skills = useMemo(() => {
    if (!progression) return [];
    const query = skillSearch.trim().toLowerCase();
    return Object.values(progression.skillRanks)
      .filter((skill) => {
        if (skillFilter === 'standard' && skill.ipMultiplier === 2) return false;
        if (skillFilter === 'difficult' && skill.ipMultiplier !== 2) return false;
        return !query ||
          skill.name.toLowerCase().includes(query) ||
          skill.category.toLowerCase().includes(query);
      })
      .sort((a, b) => a.progressionOrder - b.progressionOrder);
  }, [progression, skillFilter, skillSearch]);

  const refreshProgression = () => setRefreshVersion((current) => current + 1);

  const handleSelectCharacter = (characterId: string) => {
    setSelectedCharacterId(characterId);
    setViewedCharacterId(characterId);
  };

  const confirmAndRun = async (
    confirmation: string,
    operation: () => Promise<{ success: boolean; error?: string }>
  ) => {
    if (!window.confirm(confirmation)) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const result = await operation();
      if (!result.success) {
        setErrorMessage(result.error || 'The progression request failed.');
        return;
      }
      await Promise.all([
        refreshPlayerCharacters(),
        activeCharacter?.id === selectedCharacter?.id
          ? refreshActiveCharacter()
          : Promise.resolve(),
      ]);
      setNotice('PROGRESSION UPDATED');
      refreshProgression();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'The progression request failed.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePurchaseSkill = (skillId: string) => {
    if (!progression || !selectedCharacter) return;
    const skill = progression.skillRanks[skillId];
    if (!skill) return;
    const rank = Math.min(MAX_PROGRESSION_RANK, Math.max(0, skill.level));
    if (rank >= MAX_PROGRESSION_RANK) return;
    const targetRank = rank + 1;
    const cost = getSkillImprovementCost(targetRank, skill.ipMultiplier === 2);
    void confirmAndRun(
      `Improve ${skill.name} from Rank ${rank} to Rank ${targetRank} for ${cost} IP?`,
      () => purchaseSkillRank(activeCampaign!.id, selectedCharacter.id, skillId)
    );
  };

  const handlePurchaseRoleRank = (role: ProgressionRole) => {
    if (!progression || !selectedCharacter || role.rank >= MAX_PROGRESSION_RANK) return;
    const targetRank = role.rank + 1;
    const cost = getRoleImprovementCost(targetRank);
    void confirmAndRun(
      `Improve ${role.roleName} — ${role.abilityName} from Rank ${role.rank} to Rank ${targetRank} for ${cost} IP?`,
      () => purchaseRoleRank(activeCampaign!.id, selectedCharacter.id, role.roleId)
    );
  };

  const handleAcquireRole = () => {
    if (!progression || !selectedCharacter || !selectedRoleId) return;
    const role = availableRoles.find((item) => item.id === selectedRoleId);
    if (!role) return;
    void confirmAndRun(
      `Acquire ${role.name} at Rank 1 for 60 IP? Remaining balance: ${progression.availableIp - 60} IP.`,
      () => acquireRole(activeCampaign!.id, selectedCharacter.id, role.id)
    );
  };

  const newestRole = roleRecords[roleRecords.length - 1] ?? null;
  const selectedNewRole = CYBERPUNK_ROLES.find((role) => role.id === selectedRoleId);
  const portraitUrl = selectedCharacter?.characterData.profile.portraitUrl;
  const historyRole = (roleId: string | null) =>
    roleRecords.find((role) => role.roleId === roleId)?.roleName ?? roleId;

  return (
    <div className="progression-page">
      <div className="progression-shell">
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <header className="progression-header">
          <div>
            <h1>CHARACTER PROGRESSION</h1>
            <p>POST-CREATION ADVANCEMENT // IP LEDGER</p>
          </div>
          <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
        </header>

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="character-progression"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section className="progression-content">
            {playerCharacters.length > 1 && (
              <label className="progression-character-select">
                <span>CHARACTER</span>
                <select
                  value={selectedCharacterId}
                  onChange={(event) => handleSelectCharacter(event.target.value)}
                >
                  {playerCharacters.map((character) => (
                    <option key={character.id} value={character.id}>
                      {character.characterName}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selectedCharacter && (
              <div className="progression-character-card">
                {portraitUrl ? (
                  <img src={portraitUrl} alt="" />
                ) : (
                  <div className="progression-avatar">
                    {selectedCharacter.characterName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="progression-character-identity">
                  <span>{selectedCharacter.characterData.profile.role || 'EDGERUNNER'}</span>
                  <h2>{selectedCharacter.characterName}</h2>
                  <button type="button" onClick={() => onNavigate('character-overview')}>
                    ← CHARACTER OVERVIEW
                  </button>
                </div>
              </div>
            )}

            {progression && (
              <>
                <div className="progression-summary-grid">
                  <div className="progression-stat progression-stat-available">
                    <span>AVAILABLE IP</span>
                    <strong>{progression.availableIp.toLocaleString()}</strong>
                  </div>
                  <div className="progression-stat">
                    <span>TOTAL EARNED</span>
                    <strong>{progression.totalEarnedIp.toLocaleString()} IP</strong>
                  </div>
                  <div className="progression-stat">
                    <span>TOTAL SPENT</span>
                    <strong>{progression.totalSpentIp.toLocaleString()} IP</strong>
                  </div>
                </div>

                <nav className="progression-tabs" aria-label="Character progression sections">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={activeTab === tab.id ? 'active' : ''}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>

                {notice && <div className="progression-notice">{notice}</div>}
                {activeTab === 'skills' && (
                  <section className="progression-section">
                    <div className="progression-section-heading">
                      <div>
                        <h2>SKILL PROGRESSION</h2>
                        <p>Advance one rank at a time. Costs are calculated by the server.</p>
                      </div>
                      <input
                        type="search"
                        value={skillSearch}
                        onChange={(event) => setSkillSearch(event.target.value)}
                        placeholder="SEARCH SKILLS"
                        aria-label="Search skills"
                      />
                    </div>
                    <div className="progression-filter-row">
                      {(['all', 'standard', 'difficult'] as SkillFilter[]).map((filter) => (
                        <button
                          key={filter}
                          type="button"
                          className={skillFilter === filter ? 'active' : ''}
                          onClick={() => setSkillFilter(filter)}
                        >
                          {filter.toUpperCase()} SKILLS
                        </button>
                      ))}
                    </div>
                    <div className="progression-card-grid">
                      {skills.map((skill) => {
                        const rank = Math.min(MAX_PROGRESSION_RANK, Math.max(0, skill.level));
                        const targetRank = rank + 1;
                        const cost = getSkillImprovementCost(
                          targetRank,
                          skill.ipMultiplier === 2
                        );
                        const canPurchase =
                          rank < MAX_PROGRESSION_RANK &&
                          progression.availableIp >= cost &&
                          !isSubmitting;
                        return (
                          <article className="progression-item-card" key={skill.id}>
                            <div>
                              <span className="progression-item-category">
                                {skill.category} {skill.ipMultiplier === 2 ? '• DIFFICULT' : '• STANDARD'}
                              </span>
                              <h3>{skill.name}</h3>
                              <p>
                                CURRENT RANK <strong>{rank}</strong>
                                {rank < MAX_PROGRESSION_RANK && (
                                  <> · NEXT RANK <strong>{targetRank}</strong></>
                                )}
                              </p>
                            </div>
                            <div className="progression-item-action">
                              <span>
                                {rank >= MAX_PROGRESSION_RANK
                                  ? 'MAX RANK'
                                  : `COST: ${cost.toLocaleString()} IP`}
                              </span>
                              <button
                                type="button"
                                disabled={!canPurchase}
                                onClick={() => handlePurchaseSkill(skill.id)}
                              >
                                {rank >= MAX_PROGRESSION_RANK
                                  ? 'MAXED'
                                  : isSubmitting
                                  ? 'PROCESSING...'
                                  : `PURCHASE RANK ${targetRank}`}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                      {skills.length === 0 && (
                        <div className="progression-empty">
                          No Skills match the selected search or filter.
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {activeTab === 'roles' && (
                  <section className="progression-section">
                    <div className="progression-section-heading">
                      <div>
                        <h2>ROLE PROGRESSION</h2>
                        <p>Previously acquired Role Abilities remain available to improve.</p>
                      </div>
                    </div>
                    <div className="progression-card-grid">
                      {roleRecords.map((role) => {
                        const meta = CYBERPUNK_ROLES.find((item) => item.id === role.roleId);
                        const cost = getRoleImprovementCost(role.rank + 1);
                        const canPurchase =
                          role.rank < MAX_PROGRESSION_RANK &&
                          progression.availableIp >= cost &&
                          !isSubmitting;
                        return (
                          <article className="progression-item-card" key={role.roleId}>
                            <div>
                              <span className="progression-item-category">
                                ROLE {role.acquisitionOrder} {role === newestRole ? '• NEWEST' : ''}
                              </span>
                              <h3>{role.roleName}</h3>
                              <p className="progression-ability">{role.abilityName}</p>
                              {meta?.abilityDescription && (
                                <p className="progression-role-description">
                                  {meta.abilityDescription}
                                </p>
                              )}
                              <p>
                                CURRENT RANK <strong>{role.rank}</strong>
                                {role.rank < MAX_PROGRESSION_RANK && (
                                  <> · NEXT RANK <strong>{role.rank + 1}</strong></>
                                )}
                              </p>
                            </div>
                            <div className="progression-item-action">
                              <span>
                                {role.rank >= MAX_PROGRESSION_RANK
                                  ? 'MAX RANK'
                                  : `COST: ${cost.toLocaleString()} IP`}
                              </span>
                              <button
                                type="button"
                                disabled={!canPurchase}
                                onClick={() => handlePurchaseRoleRank(role)}
                              >
                                {role.rank >= MAX_PROGRESSION_RANK
                                  ? 'MAXED'
                                  : `PURCHASE RANK ${role.rank + 1}`}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                      {roleRecords.length === 0 && (
                        <div className="progression-empty">
                          No acquired Role Ability was found for this character.
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {activeTab === 'multiclass' && (
                  <section className="progression-section">
                    <h2>ACQUIRE ANOTHER ROLE</h2>
                    {canAcquireAnotherRole(roleRecords) ? (
                      <div className="progression-multiclass-card">
                        <p>
                          Newest Role: <strong>{newestRole?.roleName}</strong> — Rank{' '}
                          <strong>{newestRole?.rank}</strong>
                        </p>
                        <label>
                          AVAILABLE ROLE
                          <select
                            value={selectedRoleId}
                            onChange={(event) => setSelectedRoleId(event.target.value)}
                          >
                            {availableRoles.map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        {selectedNewRole ? (
                          <div className="progression-role-preview">
                            <h3>{selectedNewRole.name}</h3>
                            <p>{selectedNewRole.description}</p>
                            <strong>ROLE ABILITY: {selectedNewRole.ability}</strong>
                            <span>Begins at Rank 1 • Cost: 60 IP</span>
                            <span>
                              Balance after purchase:{' '}
                              {Math.max(0, progression.availableIp - 60).toLocaleString()} IP
                            </span>
                          </div>
                        ) : (
                          <div className="progression-empty">All available Roles are acquired.</div>
                        )}
                        <button
                          type="button"
                          className="progression-primary-action"
                          disabled={
                            !selectedNewRole ||
                            progression.availableIp < 60 ||
                            isSubmitting
                          }
                          onClick={handleAcquireRole}
                        >
                          {progression.availableIp < 60 ? 'NEED 60 IP' : 'ACQUIRE ROLE'}
                        </button>
                      </div>
                    ) : (
                      <div className="progression-requirement">
                        You must reach Rank 4 in your most recently acquired Role Ability before
                        adopting another Role.
                        {newestRole && (
                          <span>
                            Current requirement: {newestRole.roleName} — Rank 4
                            (currently Rank {newestRole.rank}).
                          </span>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {activeTab === 'history' && (
                  <section className="progression-section">
                    <div className="progression-section-heading">
                      <div>
                        <h2>IP HISTORY</h2>
                        <p>Transaction entries are recorded by the campaign server.</p>
                      </div>
                    </div>
                    <div className="progression-history-list">
                      {transactions.map((transaction) => (
                        <article className="progression-history-row" key={transaction.id}>
                          <div>
                            <span>{formatTransactionType(transaction.transactionType)}</span>
                            <h3>{transaction.description}</h3>
                            <small>
                              {new Date(transaction.createdAt).toLocaleString()}
                              {transaction.rewardCategory
                                ? ` · ${CATEGORY_LABELS[transaction.rewardCategory]}`
                                : ''}
                            </small>
                          </div>
                          <div className="progression-history-amount">
                            <strong className={transaction.amountIp > 0 ? 'earned' : 'spent'}>
                              {transaction.amountIp > 0 ? '+' : ''}
                              {transaction.amountIp.toLocaleString()} IP
                            </strong>
                            <small>
                              BALANCE {transaction.resultingBalance.toLocaleString()} IP
                            </small>
                          </div>
                        </article>
                      ))}
                      {transactions.length === 0 && (
                        <div className="progression-empty">No IP transactions are recorded yet.</div>
                      )}
                    </div>
                  </section>
                )}
              </>
            )}

            {isLoading && <div className="progression-loading">SYNCING CHARACTER PROGRESSION...</div>}
            {!isLoading && errorMessage && (
              <div className="progression-error" role="alert">{errorMessage}</div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
