import React, { useEffect, useMemo, useState } from 'react';
import {
  CoreRulebookCatalogItem,
  CORE_RULEBOOK_SEED_CATEGORIES,
  CoreRulebookSeedCategoryId,
} from './coreRulebookMarketplaceCatalog';

export interface MarketplaceCatalogSeedSummary {
  importedCount: number;
  skippedCount: number;
  failedCount: number;
  importedCategories: string[];
  shelfRowsStored?: number;
  unresolvedCount?: number;
  error?: string;
}

interface MarketplaceCatalogSeedModalProps {
  isOpen: boolean;
  campaignName: string;
  catalog: CoreRulebookCatalogItem[];
  isImporting: boolean;
  summary: MarketplaceCatalogSeedSummary | null;
  onClose: () => void;
  onImport: (items: CoreRulebookCatalogItem[]) => void;
}

export const MarketplaceCatalogSeedModal: React.FC<
  MarketplaceCatalogSeedModalProps
> = ({
  isOpen,
  campaignName,
  catalog,
  isImporting,
  summary,
  onClose,
  onImport,
}) => {
  const [selectedCategories, setSelectedCategories] = useState<
    Set<CoreRulebookSeedCategoryId>
  >(new Set());

  const categoryCounts = useMemo(() => {
    const counts = new Map<CoreRulebookSeedCategoryId, number>();
    for (const item of catalog) {
      counts.set(item.seedCategory, (counts.get(item.seedCategory) ?? 0) + 1);
    }
    return counts;
  }, [catalog]);

  useEffect(() => {
    if (isOpen) {
      setSelectedCategories(
        new Set(
          CORE_RULEBOOK_SEED_CATEGORIES.filter(
            (category) => (categoryCounts.get(category.id) ?? 0) > 0
          ).map((category) => category.id)
        )
      );
    }
  }, [categoryCounts, isOpen]);

  if (!isOpen) return null;

  const selectedItems = catalog.filter((item) =>
    selectedCategories.has(item.seedCategory)
  );
  const populatedCategories = CORE_RULEBOOK_SEED_CATEGORIES.filter(
    (category) => (categoryCounts.get(category.id) ?? 0) > 0
  );
  const allSelected =
    populatedCategories.length > 0 &&
    populatedCategories.every((category) =>
      selectedCategories.has(category.id)
    );

  const toggleCategory = (categoryId: CoreRulebookSeedCategoryId) => {
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  };

  return (
    <div
      className="cyber-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isImporting) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflowY: 'auto',
        padding: '16px',
        background: 'rgba(2, 2, 6, 0.88)',
      }}
    >
      <section
        className="cyber-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="marketplace-seed-title"
        style={{
          width: 'min(100%, 680px)',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          background: '#0a0a10',
          border: '1.5px solid #ffb700',
          boxShadow: '0 0 32px rgba(255, 183, 0, 0.25)',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            borderBottom: '1px solid rgba(255, 183, 0, 0.35)',
            paddingBottom: '12px',
          }}
        >
          <div>
            <h2
              id="marketplace-seed-title"
              style={{
                margin: 0,
                color: '#ffd166',
                fontFamily: 'var(--font-display)',
                fontSize: '20px',
                letterSpacing: '1px',
              }}
            >
              SEED RULEBOOK &amp; NIGHT MARKET INDEX
            </h2>
            <p
              style={{
                margin: '7px 0 0',
                color: '#b8b8c8',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                lineHeight: 1.5,
              }}
            >
              Import Core Rulebook and Night Market Index v1.1 items into the main Marketplace table for {campaignName}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            aria-label="Close catalog import"
            style={{
              background: 'transparent',
              border: '1px solid var(--red-tint-border)',
              color: 'var(--accent-label)',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              padding: '5px 9px',
              cursor: isImporting ? 'not-allowed' : 'pointer',
            }}
          >
            ✕
          </button>
        </header>

        <p
          style={{
            margin: 0,
            color: '#e6e6f2',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            lineHeight: 1.55,
          }}
        >
          Choose individual categories or select the complete catalog. Only
          missing catalog items will be added; existing listings and purchases
          will not be changed.
        </p>

        {catalog.length === 0 && (
          <div
            role="status"
            style={{
              padding: '12px',
              color: '#ffd166',
              background: 'rgba(255, 183, 0, 0.08)',
              border: '1px solid rgba(255, 183, 0, 0.35)',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              lineHeight: 1.5,
            }}
          >
            No validated bundled item data is available for seeding.
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <strong
            style={{
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
            }}
          >
            {selectedItems.length} ITEMS SELECTED
          </strong>
          <button
            type="button"
            disabled={populatedCategories.length === 0}
            onClick={() =>
              setSelectedCategories(
                allSelected
                  ? new Set()
                  : new Set(populatedCategories.map((category) => category.id))
              )
            }
            style={{
              padding: '5px 9px',
              color: '#00f0ff',
              background: 'rgba(0, 240, 255, 0.07)',
              border: '1px solid rgba(0, 240, 255, 0.45)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              cursor: populatedCategories.length === 0 ? 'not-allowed' : 'pointer',
              opacity: populatedCategories.length === 0 ? 0.55 : 1,
            }}
          >
            {allSelected ? 'CLEAR SELECTION' : 'SELECT COMPLETE CATALOG'}
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '8px',
          }}
        >
          {CORE_RULEBOOK_SEED_CATEGORIES.map((category) => {
            const count = categoryCounts.get(category.id) ?? 0;
            return (
              <label
                key={category.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  minHeight: '42px',
                  padding: '8px 10px',
                  border: '1px solid rgba(0, 240, 255, 0.2)',
                  background: selectedCategories.has(category.id)
                    ? 'rgba(0, 240, 255, 0.08)'
                    : 'rgba(255, 255, 255, 0.025)',
                  color: count > 0 ? '#e6e6f2' : '#747486',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  cursor: count > 0 ? 'pointer' : 'not-allowed',
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedCategories.has(category.id)}
                  disabled={count === 0 || isImporting}
                  onChange={() => toggleCategory(category.id)}
                />
                <span style={{ flex: 1 }}>{category.label}</span>
                <span>{count}</span>
              </label>
            );
          })}
        </div>

        {summary && (
          <div
            role={summary.error ? 'alert' : 'status'}
            style={{
              padding: '12px',
              color: summary.error ? 'var(--accent-label)' : '#b8f7cf',
              background: summary.error
                ? 'var(--red-tint-sm)'
                : 'rgba(0, 255, 128, 0.06)',
              border: `1px solid ${
                summary.error ? 'var(--red-tint-border)' : 'rgba(0, 255, 128, 0.3)'
              }`,
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              lineHeight: 1.6,
            }}
          >
            {summary.error ? (
              <>
                <strong>Import failed; the atomic operation made no changes.</strong>
                <div>Items failed: {summary.failedCount}</div>
                <div>{summary.error}</div>
              </>
            ) : (
              <>
                <strong>
                  {summary.importedCount === 0
                    ? 'Marketplace already has all selected items; no new items were needed.'
                    : 'Catalog import complete.'}
                </strong>
                <div>Items imported: {summary.importedCount}</div>
                <div>Skipped because they already exist: {summary.skippedCount}</div>
                <div>Items failed: {summary.failedCount}</div>
                <div>
                  Categories successfully imported:{' '}
                  {summary.importedCategories.length > 0
                    ? summary.importedCategories.join(', ')
                    : 'None'}
                </div>
                {summary.shelfRowsStored !== undefined && (
                  <div>Market table rows stored: {summary.shelfRowsStored}</div>
                )}
                {(summary.unresolvedCount ?? 0) > 0 && (
                  <div>
                    Source rows excluded because required data is incomplete: {summary.unresolvedCount}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <footer
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '9px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            style={{
              padding: '9px 13px',
              color: '#d0d0dc',
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              cursor: isImporting ? 'not-allowed' : 'pointer',
            }}
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={() => onImport(selectedItems)}
            disabled={isImporting || selectedItems.length === 0}
            style={{
              padding: '9px 13px',
              color: '#08080c',
              background: '#ffb700',
              border: '1px solid #ffb700',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 800,
              cursor:
                isImporting || selectedItems.length === 0
                  ? 'not-allowed'
                  : 'pointer',
              opacity: isImporting || selectedItems.length === 0 ? 0.55 : 1,
            }}
          >
            {isImporting ? 'IMPORTING...' : 'IMPORT SELECTED ITEMS'}
          </button>
        </footer>
      </section>
    </div>
  );
};
