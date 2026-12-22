import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CampaignCharacterRecord } from '../../types/campaign';
import {
  fetchGmCurrencyTransactions,
  gmAdjustCharacterEbRpc,
  GmCurrencyTransactionRecord,
} from '../../../backend/campaigns/campaignOperationsService';

interface GmEurobuckPanelProps {
  campaignId: string;
  characters: CampaignCharacterRecord[];
  defaultCharacterId?: string;
  lockCharacterSelection?: boolean;
  onBalanceUpdated?: () => Promise<void> | void;
}

const inputStyle: React.CSSProperties = {
  background: '#050509',
  border: '1px solid rgba(255, 183, 0, 0.45)',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  padding: '7px 9px',
};

export const GmEurobuckPanel: React.FC<GmEurobuckPanelProps> = ({
  campaignId,
  characters,
  defaultCharacterId,
  lockCharacterSelection = false,
  onBalanceUpdated,
}) => {
  const [selectedCharId, setSelectedCharId] = useState(
    defaultCharacterId || characters[0]?.id || ''
  );
  const [action, setAction] = useState<'add' | 'deduct'>('add');
  const [amountInput, setAmountInput] = useState('100');
  const [reasonInput, setReasonInput] = useState('');
  const [transactions, setTransactions] = useState<GmCurrencyTransactionRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCharacterId) {
      setSelectedCharId(defaultCharacterId);
      return;
    }
    setSelectedCharId((curr) =>
      curr && characters.some((c) => c.id === curr) ? curr : characters[0]?.id ?? ''
    );
  }, [defaultCharacterId, characters]);

  const targetChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) ?? null,
    [characters, selectedCharId]
  );

  const loadHistory = useCallback(async () => {
    if (!campaignId) return;
    setIsLoadingHistory(true);
    const res = await fetchGmCurrencyTransactions(
      campaignId,
      lockCharacterSelection && selectedCharId ? selectedCharId : undefined
    );
    if (res.error) setError(res.error);
    else setTransactions(res.transactions);
    setIsLoadingHistory(false);
  }, [campaignId, lockCharacterSelection, selectedCharId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const charNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of characters) map[c.id] = c.characterName;
    return map;
  }, [characters]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetChar || isSubmitting) return;
    setError(null);
    setFeedback(null);

    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed <= 0) {
      setError('Enter a positive whole number of Eurobucks.');
      return;
    }

    const currentBalance = Math.max(0, Number(targetChar.characterData?.inventory?.cash ?? 0));
    if (action === 'deduct' && currentBalance < parsed) {
      setError(`Cannot deduct ${parsed.toLocaleString()} eb: ${targetChar.characterName} only has ${currentBalance.toLocaleString()} eb.`);
      return;
    }

    setIsSubmitting(true);
    const res = await gmAdjustCharacterEbRpc({
      campaignId,
      characterId: targetChar.id,
      action,
      amount: parsed,
      reason: reasonInput.trim(),
    });
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Unable to adjust Eurobucks.');
      return;
    }

    setFeedback(
      `${action === 'add' ? 'Added' : 'Deducted'} ${parsed.toLocaleString()} eb ${
        action === 'add' ? 'to' : 'from'
      } ${targetChar.characterName}: ${(res.previousBalance ?? currentBalance).toLocaleString()} eb → ${(res.newBalance ?? 0).toLocaleString()} eb.`
    );
    setReasonInput('');
    await Promise.all([loadHistory(), onBalanceUpdated?.()]);
  };

  const currentCash = Math.max(0, Number(targetChar?.characterData?.inventory?.cash ?? 0));

  return (
    <div
      style={{
        background: 'rgba(12, 11, 18, 0.96)',
        border: '1.5px solid rgba(255, 183, 0, 0.5)',
        padding: '16px',
        display: 'grid',
        gap: '12px',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: 0 }}>
            GM EUROBUCK MANAGEMENT
          </h3>
          <div style={{ fontSize: '11px', color: '#a5a5b8' }}>
            Securely add or deduct character Eurobucks with full audit logging.
          </div>
        </div>
        {targetChar && (
          <div style={{ fontSize: '13px', color: '#ffd166', fontWeight: 800 }}>
            BALANCE ({targetChar.characterName}): {currentCash.toLocaleString()} eb
          </div>
        )}
      </div>

      {error && (
        <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8ea2', fontSize: '12px' }}>
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" style={{ padding: '8px 10px', border: '1px solid #00ff88', color: '#8effc4', fontSize: '12px' }}>
          {feedback}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'flex-end' }}>
        {!lockCharacterSelection && (
          <label style={{ display: 'grid', gap: '3px', fontSize: '10.5px', color: '#ffd166' }}>
            CHARACTER
            <select
              value={selectedCharId}
              onChange={(e) => setSelectedCharId(e.target.value)}
              style={{ ...inputStyle, minWidth: '185px' }}
              disabled={characters.length === 0}
            >
              {characters.length === 0 && <option value="">No characters available</option>}
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.characterName} [{c.characterType.toUpperCase()}] ({(c.characterData?.inventory?.cash ?? 0).toLocaleString()} eb)
                </option>
              ))}
            </select>
          </label>
        )}

        <label style={{ display: 'grid', gap: '3px', fontSize: '10.5px', color: '#ffd166' }}>
          ACTION
          <select
            value={action}
            onChange={(e) => setAction(e.target.value === 'deduct' ? 'deduct' : 'add')}
            style={inputStyle}
          >
            <option value="add">+ ADD EB</option>
            <option value="deduct">- DEDUCT EB</option>
          </select>
        </label>

        <label style={{ display: 'grid', gap: '3px', fontSize: '10.5px', color: '#ffd166' }}>
          AMOUNT (EB)
          <input
            type="number"
            min={1}
            step={1}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            style={{ ...inputStyle, width: '110px' }}
            required
          />
        </label>

        <label style={{ display: 'grid', gap: '3px', fontSize: '10.5px', color: '#ffd166', flex: '1 1 200px' }}>
          REASON (OPTIONAL)
          <input
            type="text"
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            placeholder="e.g. Mission reward, Street deal, Bribe..."
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting || !targetChar}
          style={{
            background: action === 'add' ? '#00ff88' : 'var(--accent-highlight)',
            color: action === 'add' ? '#05060a' : '#ffffff',
            border: 'none',
            fontFamily: 'var(--font-display)',
            fontSize: '12px',
            fontWeight: 800,
            padding: '8px 15px',
            cursor: isSubmitting || !targetChar ? 'not-allowed' : 'pointer',
          }}
        >
          {isSubmitting ? 'PROCESSING...' : action === 'add' ? 'ADD EUROBUCKS' : 'DEDUCT EUROBUCKS'}
        </button>
      </form>

      {/* Transaction Audit History */}
      <details style={{ borderTop: '1px solid rgba(255, 183, 0, 0.25)', paddingTop: '8px' }}>
        <summary style={{ cursor: 'pointer', color: '#ffd166', fontSize: '11.5px', fontWeight: 700 }}>
          CURRENCY ADJUSTMENT HISTORY ({transactions.length}){isLoadingHistory ? ' // LOADING...' : ''}
        </summary>
        {transactions.length === 0 ? (
          <div style={{ marginTop: '8px', fontSize: '11.5px', color: '#8f8fa0' }}>
            No GM currency adjustments recorded yet.
          </div>
        ) : (
          <div style={{ marginTop: '8px', display: 'grid', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
            {transactions.map((tx) => (
              <div
                key={tx.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '6px 9px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderLeft: `3px solid ${tx.actionType === 'add' ? '#00ff88' : 'var(--accent-highlight)'}`,
                  fontSize: '11px',
                }}
              >
                <div>
                  <strong style={{ color: '#ffffff' }}>
                    {charNameMap[tx.characterId] || 'Character'}
                  </strong>{' '}
                  <span style={{ color: tx.actionType === 'add' ? '#00ff88' : 'var(--accent-label)', fontWeight: 800 }}>
                    {tx.actionType === 'add' ? '+' : '-'}
                    {tx.adjustmentAmount.toLocaleString()} eb
                  </span>{' '}
                  <span style={{ color: '#a5a5b8' }}>
                    ({tx.previousBalance.toLocaleString()} → {tx.newBalance.toLocaleString()} eb)
                  </span>
                  {tx.reason && (
                    <span style={{ color: '#ffd166' }}> — {tx.reason}</span>
                  )}
                </div>
                <span style={{ color: '#88889a', fontSize: '10px' }}>
                  {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </details>
    </div>
  );
};
