import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  adjustCharacterIp,
  awardCampaignCharacterIp,
  fetchCampaignProgression,
  fetchProgressionTransactions,
} from '../../../backend/campaigns/characterProgressionService';
import {
  ProgressionRewardCategory,
  ProgressionTransaction,
} from '../../types/progression';
import { CampaignCharacterRecord, CampaignMemberRecord } from '../../types/campaign';
import './GmImprovementPointManagementPanel.css';

interface GmImprovementPointManagementPanelProps {
  campaignId: string;
  members: CampaignMemberRecord[];
  gmUserIds: string[];
  characters: CampaignCharacterRecord[];
}

type AwardMode = 'equal' | 'custom';
type TransactionFilter = ProgressionTransaction['transactionType'] | 'all';

const REWARD_CATEGORIES: Array<{ value: ProgressionRewardCategory; label: string }> = [
  { value: 'mission_completion', label: 'Mission Completion' },
  { value: 'combat_contribution', label: 'Combat Contribution' },
  { value: 'social_contribution', label: 'Social Contribution' },
  { value: 'exploration', label: 'Exploration' },
  { value: 'roleplaying', label: 'Roleplaying' },
  { value: 'custom_gm_reward', label: 'Custom GM Reward' },
];

const TRANSACTION_TYPES: Array<{ value: TransactionFilter; label: string }> = [
  { value: 'all', label: 'All activity' },
  { value: 'opening_balance', label: 'Opening balance' },
  { value: 'ip_reward', label: 'IP rewards' },
  { value: 'skill_improvement', label: 'Skill improvements' },
  { value: 'role_ability_improvement', label: 'Role improvements' },
  { value: 'multiclassing', label: 'Multiclassing' },
  { value: 'gm_adjustment', label: 'GM adjustments' },
];

function formatTransactionType(type: ProgressionTransaction['transactionType']): string {
  return TRANSACTION_TYPES.find((option) => option.value === type)?.label ?? type;
}

function displayMember(member?: CampaignMemberRecord): string {
  return member?.displayName || member?.username || 'Campaign player';
}

export const GmImprovementPointManagementPanel: React.FC<
  GmImprovementPointManagementPanelProps
> = ({ campaignId, members, gmUserIds, characters }) => {
  const [progressions, setProgressions] = useState<
    Awaited<ReturnType<typeof fetchCampaignProgression>>['progressions']
  >([]);
  const [transactions, setTransactions] = useState<ProgressionTransaction[]>([]);
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<string[]>([]);
  const [awardMode, setAwardMode] = useState<AwardMode>('equal');
  const [equalAmount, setEqualAmount] = useState(50);
  const [customAmounts, setCustomAmounts] = useState<Record<string, number>>({});
  const [category, setCategory] = useState<ProgressionRewardCategory>('mission_completion');
  const [description, setDescription] = useState('');
  const [adjustmentCharacterId, setAdjustmentCharacterId] = useState('');
  const [adjustmentAmount, setAdjustmentAmount] = useState(0);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [characterFilter, setCharacterFilter] = useState('all');
  const [playerFilter, setPlayerFilter] = useState('all');
  const [transactionFilter, setTransactionFilter] = useState<TransactionFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<ProgressionRewardCategory | 'all'>('all');
  const [fromDate, setFromDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const hasInitializedRecipients = useRef(false);

  const players = useMemo(() => members.filter((member) => member.role === 'player'), [members]);
  const progressionByCharacterId = useMemo(
    () => new Map(progressions.map((progression) => [progression.characterId, progression])),
    [progressions]
  );
  const playerById = useMemo(
    () => new Map(members.map((member) => [member.userId, member])),
    [members]
  );
  const eligibleCharacters = useMemo(
    () =>
      characters.filter(
        (character) =>
          character.characterType === 'pc' &&
          progressionByCharacterId.has(character.id)
      ),
    [characters, progressionByCharacterId]
  );
  const characterById = useMemo(
    () => new Map(characters.map((character) => [character.id, character])),
    [characters]
  );
  const filteredTransactions = useMemo(
    () =>
      transactions.filter((transaction) => {
        const character = characterById.get(transaction.characterId);
        if (characterFilter !== 'all' && transaction.characterId !== characterFilter) return false;
        if (playerFilter !== 'all' && character?.ownerUserId !== playerFilter) return false;
        if (transactionFilter !== 'all' && transaction.transactionType !== transactionFilter) return false;
        if (categoryFilter !== 'all' && transaction.rewardCategory !== categoryFilter) return false;
        if (fromDate && transaction.createdAt.slice(0, 10) < fromDate) return false;
        return true;
      }),
    [
      categoryFilter,
      characterById,
      characterFilter,
      fromDate,
      playerFilter,
      transactions,
      transactionFilter,
    ]
  );

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const [progressionResult, historyResult] = await Promise.all([
          fetchCampaignProgression(campaignId),
          fetchProgressionTransactions(campaignId),
        ]);
        if (!isCurrent) return;
        const errors = [
          progressionResult.error,
          historyResult.error,
        ].filter((value): value is string => Boolean(value));
        if (errors.length > 0) setErrorMessage(errors.join(' '));
        setProgressions(progressionResult.progressions);
        setTransactions(historyResult.transactions);
      } catch (error: unknown) {
        if (isCurrent) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load campaign progression.'
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [campaignId, refreshVersion]);

  useEffect(() => {
    setSelectedCharacterIds((current) => {
      const currentValid = current.filter((id) =>
        eligibleCharacters.some((character) => character.id === id)
      );
      if (!hasInitializedRecipients.current && eligibleCharacters.length > 0) {
        hasInitializedRecipients.current = true;
        return eligibleCharacters.map((character) => character.id);
      }
      return currentValid;
    });
    if (!adjustmentCharacterId && eligibleCharacters.length > 0) {
      setAdjustmentCharacterId(eligibleCharacters[0].id);
    } else if (
      adjustmentCharacterId &&
      !eligibleCharacters.some((character) => character.id === adjustmentCharacterId)
    ) {
      setAdjustmentCharacterId(eligibleCharacters[0]?.id ?? '');
    }
  }, [adjustmentCharacterId, eligibleCharacters]);

  const toggleRecipient = (characterId: string) => {
    setSelectedCharacterIds((current) =>
      current.includes(characterId)
        ? current.filter((id) => id !== characterId)
        : [...current, characterId]
    );
  };

  const handleAward = async () => {
    const recipients = eligibleCharacters.filter((character) =>
      selectedCharacterIds.includes(character.id)
    );
    if (recipients.length === 0) {
      setErrorMessage('Select at least one eligible Player Character.');
      return;
    }
    const awards = recipients.map((character) => ({
      characterId: character.id,
      amountIp: awardMode === 'equal' ? equalAmount : customAmounts[character.id] ?? 0,
    }));
    if (awards.some((award) =>
      !Number.isInteger(award.amountIp) || award.amountIp < 1 || award.amountIp > 999999999
    )) {
      setErrorMessage('Each selected character must receive between 1 and 999,999,999 IP.');
      return;
    }
    if (awards.length > 100) {
      setErrorMessage('A single award can include no more than 100 Player Characters.');
      return;
    }
    if (!description.trim()) {
      setErrorMessage('Enter a reason for this IP award.');
      return;
    }
    const awardSummary = awards
      .map((award) => {
        const character = characterById.get(award.characterId);
        return `${character?.characterName ?? 'Character'}: ${award.amountIp} IP`;
      })
      .join('\n');
    if (!window.confirm(`Confirm ${category.replace(/_/g, ' ')} award?\n\n${awardSummary}`)) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const result = await awardCampaignCharacterIp(
        campaignId,
        awards,
        category,
        description.trim()
      );
      if (!result.success) {
        setErrorMessage(result.error || 'The IP award could not be recorded.');
        return;
      }
      setNotice(`RECORDED IP FOR ${awards.length} PLAYER CHARACTER${awards.length === 1 ? '' : 'S'}.`);
      setDescription('');
      setSelectedCharacterIds([]);
      setRefreshVersion((version) => version + 1);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'The IP award could not be recorded.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdjustment = async () => {
    if (
      !adjustmentCharacterId ||
      !Number.isInteger(adjustmentAmount) ||
      adjustmentAmount === 0 ||
      adjustmentAmount < -999999999 ||
      adjustmentAmount > 999999999
    ) {
      setErrorMessage('Choose a character and enter a whole number adjustment from -999,999,999 to 999,999,999 (excluding zero).');
      return;
    }
    if (!adjustmentReason.trim()) {
      setErrorMessage('Enter a reason for the IP adjustment.');
      return;
    }
    const character = characterById.get(adjustmentCharacterId);
    if (!window.confirm(
      `Apply ${adjustmentAmount > 0 ? '+' : ''}${adjustmentAmount} IP to ${character?.characterName ?? 'this character'}?\n\nThis correction will be recorded in the ledger.`
    )) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const result = await adjustCharacterIp(
        campaignId,
        adjustmentCharacterId,
        adjustmentAmount,
        adjustmentReason.trim()
      );
      if (!result.success) {
        setErrorMessage(result.error || 'The IP adjustment could not be recorded.');
        return;
      }
      setNotice('LEDGER ADJUSTMENT RECORDED.');
      setAdjustmentAmount(0);
      setAdjustmentReason('');
      setRefreshVersion((version) => version + 1);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'The IP adjustment could not be recorded.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="gm-ip-panel">
      <header className="gm-ip-heading">
        <div>
          <span>CAMPAIGN ECONOMY // CHARACTER PROGRESSION</span>
          <h2>IMPROVEMENT POINTS</h2>
        </div>
        <button type="button" onClick={() => setRefreshVersion((version) => version + 1)}>
          ↻ REFRESH DATA
        </button>
      </header>

      {notice && <div className="gm-ip-notice" role="status">{notice}</div>}
      {errorMessage && <div className="gm-ip-error" role="alert">{errorMessage}</div>}
      {isLoading && <div className="gm-ip-loading">SYNCING CAMPAIGN LEDGER...</div>}

      <section className="gm-ip-section">
        <div className="gm-ip-section-title">
          <div>
            <h3>AWARD IP</h3>
            <p>Reward selected Player Characters; the server records each balance change atomically.</p>
          </div>
        </div>

        <div className="gm-ip-award-controls">
          <label>
            <span>REWARD CATEGORY</span>
            <select value={category} onChange={(event) => setCategory(event.target.value as ProgressionRewardCategory)}>
              {REWARD_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>AWARD MODE</span>
            <select value={awardMode} onChange={(event) => setAwardMode(event.target.value as AwardMode)}>
              <option value="equal">Same amount for everyone selected</option>
              <option value="custom">Set amounts individually</option>
            </select>
          </label>
          {awardMode === 'equal' && (
            <label>
              <span>IP PER CHARACTER</span>
              <input
                type="number"
                min={1}
                step={1}
                value={equalAmount}
                onChange={(event) => setEqualAmount(Number(event.target.value))}
              />
            </label>
          )}
        </div>

        <label className="gm-ip-description">
          <span>REASON / SESSION NOTE</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Describe the mission, achievement, or reward..."
          />
        </label>

        <div className="gm-ip-recipient-tools">
          <strong>RECIPIENTS ({selectedCharacterIds.length}/{eligibleCharacters.length})</strong>
          <button
            type="button"
            onClick={() =>
              setSelectedCharacterIds(
                selectedCharacterIds.length === eligibleCharacters.length
                  ? []
                  : eligibleCharacters.map((character) => character.id)
              )
            }
          >
            {selectedCharacterIds.length === eligibleCharacters.length ? 'DESELECT ALL' : 'SELECT ALL'}
          </button>
        </div>

        <div className="gm-ip-recipient-list">
          {characters.filter((character) => character.characterType === 'pc').map((character) => {
            const progression = progressionByCharacterId.get(character.id);
            const owner = playerById.get(character.ownerUserId);
            const selected = selectedCharacterIds.includes(character.id);
            return (
              <label
                className={`gm-ip-recipient${progression ? '' : ' is-unavailable'}`}
                key={character.id}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={!progression || isSubmitting || isLoading}
                  onChange={() => toggleRecipient(character.id)}
                />
                <span className="gm-ip-recipient-name">
                  <strong>{character.characterName}</strong>
                  <small>{displayMember(owner)}</small>
                </span>
                <span className="gm-ip-balance">
                  {progression ? `${progression.availableIp.toLocaleString()} IP` : 'NOT INITIALIZED'}
                </span>
                {awardMode === 'custom' && (
                  <input
                    className="gm-ip-custom-amount"
                    aria-label={`IP award for ${character.characterName}`}
                    type="number"
                    min={1}
                    step={1}
                    value={customAmounts[character.id] ?? 0}
                    disabled={!progression || !selected || isSubmitting || isLoading}
                    onChange={(event) =>
                      setCustomAmounts((current) => ({
                        ...current,
                        [character.id]: Number(event.target.value),
                      }))
                    }
                  />
                )}
              </label>
            );
          })}
          {characters.every((character) => character.characterType !== 'pc') && (
            <div className="gm-ip-empty">No Player Characters are available in this campaign.</div>
          )}
        </div>

        <button
          className="gm-ip-primary"
          type="button"
          disabled={isSubmitting || isLoading || eligibleCharacters.length === 0}
          onClick={() => void handleAward()}
        >
          {isSubmitting ? 'RECORDING...' : 'RECORD IP AWARD'}
        </button>
      </section>

      <section className="gm-ip-section">
        <div className="gm-ip-section-title">
          <div>
            <h3>LEDGER CORRECTION</h3>
            <p>Corrections create a new auditable transaction; prior entries are never overwritten.</p>
          </div>
        </div>
        <div className="gm-ip-adjustment-controls">
          <label>
            <span>PLAYER CHARACTER</span>
            <select
              value={adjustmentCharacterId}
              onChange={(event) => setAdjustmentCharacterId(event.target.value)}
            >
              {eligibleCharacters.map((character) => (
                <option key={character.id} value={character.id}>{character.characterName}</option>
              ))}
            </select>
          </label>
          <label>
            <span>SIGNED IP CHANGE</span>
            <input
              type="number"
              step={1}
              value={adjustmentAmount}
              onChange={(event) => setAdjustmentAmount(Number(event.target.value))}
            />
          </label>
          <label className="gm-ip-adjustment-reason">
            <span>REASON</span>
            <input
              value={adjustmentReason}
              maxLength={500}
              onChange={(event) => setAdjustmentReason(event.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={isSubmitting || isLoading || eligibleCharacters.length === 0}
            onClick={() => void handleAdjustment()}
          >
            {isSubmitting ? 'RECORDING...' : 'RECORD CORRECTION'}
          </button>
        </div>
      </section>

      <section className="gm-ip-section">
        <div className="gm-ip-section-title">
          <div>
            <h3>CAMPAIGN IP LEDGER</h3>
            <p>Filter recorded awards, purchases, opening balances, and corrections.</p>
          </div>
        </div>
        <div className="gm-ip-filters">
          <label>
            <span>PLAYER</span>
            <select value={playerFilter} onChange={(event) => setPlayerFilter(event.target.value)}>
              <option value="all">All players</option>
              {players.map((player) => (
                <option key={player.userId} value={player.userId}>{displayMember(player)}</option>
              ))}
            </select>
          </label>
          <label>
            <span>CHARACTER</span>
            <select value={characterFilter} onChange={(event) => setCharacterFilter(event.target.value)}>
              <option value="all">All characters</option>
              {characters.map((character) => (
                <option key={character.id} value={character.id}>{character.characterName}</option>
              ))}
            </select>
          </label>
          <label>
            <span>ACTIVITY TYPE</span>
            <select value={transactionFilter} onChange={(event) => setTransactionFilter(event.target.value as TransactionFilter)}>
              {TRANSACTION_TYPES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>REWARD CATEGORY</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as ProgressionRewardCategory | 'all')}>
              <option value="all">All categories</option>
              {REWARD_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>FROM DATE</span>
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </label>
        </div>
        <div className="gm-ip-ledger">
          {filteredTransactions.map((transaction) => {
            const character = characterById.get(transaction.characterId);
            const owner = character ? playerById.get(character.ownerUserId) : undefined;
            const actor = transaction.actorUserId
              ? playerById.get(transaction.actorUserId)
              : undefined;
            const actorName = transaction.actorUserId && gmUserIds.includes(transaction.actorUserId)
              ? 'Campaign GM'
              : actor
                ? displayMember(actor)
                : transaction.actorUserId
                  ? 'Campaign user'
                  : 'System';
            return (
              <article className="gm-ip-ledger-row" key={transaction.id}>
                <div className="gm-ip-ledger-main">
                  <span>{formatTransactionType(transaction.transactionType)}{transaction.rewardCategory ? ` · ${REWARD_CATEGORIES.find((item) => item.value === transaction.rewardCategory)?.label ?? transaction.rewardCategory}` : ''}</span>
                  <strong>{character?.characterName ?? 'Unavailable character'}</strong>
                  <small>{displayMember(owner)} · {transaction.description} · By {actorName}</small>
                </div>
                <div className="gm-ip-ledger-result">
                  <strong className={transaction.amountIp > 0 ? 'is-positive' : 'is-negative'}>
                    {transaction.amountIp > 0 ? '+' : ''}{transaction.amountIp.toLocaleString()} IP
                  </strong>
                  <small>BALANCE {transaction.resultingBalance.toLocaleString()} IP</small>
                  <time dateTime={transaction.createdAt}>
                    {transaction.createdAt ? new Date(transaction.createdAt).toLocaleString() : 'Unknown date'}
                  </time>
                </div>
              </article>
            );
          })}
          {!isLoading && filteredTransactions.length === 0 && (
            <div className="gm-ip-empty">No ledger entries match these filters.</div>
          )}
        </div>
      </section>
    </div>
  );
};
