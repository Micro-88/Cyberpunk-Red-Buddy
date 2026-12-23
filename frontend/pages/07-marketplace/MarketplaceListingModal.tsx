import React, { useState, useEffect } from 'react';
import {
  CampaignMarketplaceItem,
  CampaignMarketplaceItemData,
  MarketplaceCategoryKey,
  MarketplaceItemInput,
} from '../../types/campaign';
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_GRAPHIC_PRESETS,
  resolveGraphicIdForItem,
} from './marketplaceData';
import { STREET_ECONOMY_CATALOG } from './streetEconomyCatalog';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { uploadMarketplaceImage } from '../../../backend/campaigns/marketplaceService';
import { MARKET_PRICE_CATEGORIES, derivePriceTier } from '../../utils/marketplaceEconomy';

interface MarketplaceListingModalProps {
  isOpen: boolean;
  campaignId: string;
  editingItem: CampaignMarketplaceItem | null;
  defaultCategory?: MarketplaceCategoryKey;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSave: (input: MarketplaceItemInput, editingId?: string) => Promise<void>;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#050508',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '12.5px',
  padding: '8px 10px',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontFamily: 'var(--font-mono)',
  fontSize: '11px',
  color: 'var(--accent-label)',
  fontWeight: 700,
  marginBottom: '4px',
  letterSpacing: '0.8px',
};

export const MarketplaceListingModal: React.FC<MarketplaceListingModalProps> = ({
  isOpen,
  campaignId,
  editingItem,
  defaultCategory = 'weapons',
  isSubmitting,
  errorMessage,
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<MarketplaceCategoryKey>(defaultCategory);
  const [itemName, setItemName] = useState('');
  const [itemType, setItemType] = useState('');
  const [price, setPrice] = useState('100');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [graphicId, setGraphicId] = useState('malorian-arms-3516');
  const [isAvailable, setIsAvailable] = useState(true);
  const [weightKg, setWeightKg] = useState('1.0');
  const [rarity, setRarity] = useState('Standard');

  // Weapons
  const [damage, setDamage] = useState('3D6');
  const [weaponType, setWeaponType] = useState('Heavy Pistol');
  const [magazineCapacity, setMagazineCapacity] = useState('8');
  const [range, setRange] = useState('Medium (0-25m)');
  const [rof, setRof] = useState('2');
  const [caliber, setCaliber] = useState('');
  const [attachmentsText, setAttachmentsText] = useState('');
  const [reqSkill, setReqSkill] = useState('Handgun');

  // Armor
  const [stoppingPower, setStoppingPower] = useState('11');
  const [armorType, setArmorType] = useState('Body Armor');
  const [armorPenalty, setArmorPenalty] = useState('0');

  // Cyberware
  const [humanityLoss, setHumanityLoss] = useState('7 (2D6)');
  const [installReq, setInstallReq] = useState('Clinic / Ripperdoc');
  const [cyberwareSlot, setCyberwareSlot] = useState('Neuralware');
  const [bodySystem, setBodySystem] = useState('neuralLink');

  // Vehicles / Consumables / Other / Metadata
  const [topSpeed, setTopSpeed] = useState('');
  const [seats, setSeats] = useState('');
  const [effect, setEffect] = useState('');
  const [duration, setDuration] = useState('');
  const [styleName, setStyleName] = useState('');
  const [marketShelfCategory, setMarketShelfCategory] = useState('');
  const [sourceBook, setSourceBook] = useState('Homebrew');
  const [customPropsText, setCustomPropsText] = useState('');

  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);

    if (editingItem) {
      const d = editingItem.itemData || {};
      setCategory(editingItem.category);
      setItemName(editingItem.itemName);
      setItemType(editingItem.itemType);
      setPrice(String(editingItem.price));
      setDescription(editingItem.description || '');
      setImageUrl(editingItem.imageUrl || '');
      setGraphicId(
        resolveGraphicIdForItem(editingItem.itemName, editingItem.category, d.graphicId)
      );
      setIsAvailable(editingItem.isAvailable);
      setWeightKg(d.weightKg !== undefined ? String(d.weightKg) : '1.0');
      const matchedTier = MARKET_PRICE_CATEGORIES.find(
        (c) => c.id === derivePriceTier(editingItem.price, d.rarity)
      );
      setRarity(matchedTier ? matchedTier.label : d.rarity || 'Everyday');

      setDamage(d.damage || '3D6');
      setWeaponType(d.weaponType || editingItem.itemType || 'Heavy Pistol');
      setMagazineCapacity(d.magazineCapacity !== undefined ? String(d.magazineCapacity) : '8');
      setRange(d.range || 'Medium');
      setRof(d.rof !== undefined ? String(d.rof) : '1');
      setCaliber(d.caliber || '');
      setAttachmentsText(Array.isArray(d.availableAttachments) ? d.availableAttachments.join(', ') : '');
      setReqSkill(d.requirements?.skill || '');

      setStoppingPower(d.stoppingPower !== undefined ? String(d.stoppingPower) : '11');
      setArmorType(d.armorType || editingItem.itemType || 'Body Armor');
      setArmorPenalty(d.armorPenalty !== undefined ? String(d.armorPenalty) : '0');

      setHumanityLoss(d.humanityLoss !== undefined ? String(d.humanityLoss) : '7 (2D6)');
      setInstallReq(d.installationRequirement || 'Clinic / Ripperdoc');
      setCyberwareSlot(d.cyberwareSlot || 'Internal');
      setBodySystem(d.bodySystem || 'internalCyberware');

      setTopSpeed(d.topSpeed || '');
      setSeats(d.seats !== undefined ? String(d.seats) : '');
      setEffect(d.effect || '');
      setDuration(d.duration || '');
      setStyleName(d.style || '');
      setMarketShelfCategory(d.marketShelfCategory || '');
      setSourceBook(d.sourceBook || (d.isHomebrew ? 'Homebrew' : ''));
      setCustomPropsText(
        d.customProperties
          ? Object.entries(d.customProperties)
              .map(([k, v]) => `${k}: ${v}`)
              .join('\n')
          : ''
      );
    } else {
      setCategory(defaultCategory);
      setItemName('');
      setItemType(
        MARKETPLACE_CATEGORIES.find((c) => c.id === defaultCategory)?.label || 'Gear'
      );
      setPrice('100');
      setDescription('');
      setImageUrl('');
      setGraphicId(resolveGraphicIdForItem('', defaultCategory));
      setIsAvailable(true);
      setWeightKg('1.0');
      setRarity('Premium');
      setDamage('3D6');
      setWeaponType('Heavy Pistol');
      setMagazineCapacity('8');
      setRange('Medium (0-25m)');
      setRof('2');
      setCaliber('');
      setAttachmentsText('');
      setReqSkill('Handgun');
      setStoppingPower('11');
      setArmorType('Body Armor');
      setArmorPenalty('0');
      setHumanityLoss('7 (2D6)');
      setInstallReq('Clinic / Ripperdoc');
      setCyberwareSlot('Neuralware');
      setBodySystem('neuralLink');
      setTopSpeed('');
      setSeats('');
      setEffect('');
      setDuration('');
      setStyleName('');
      setMarketShelfCategory('');
      setSourceBook('Homebrew');
      setCustomPropsText('');
    }
  }, [isOpen, editingItem, defaultCategory]);

  if (!isOpen) return null;

  const applyQuickTemplate = (templateIdxStr: string) => {
    const idx = parseInt(templateIdxStr, 10);
    if (!Number.isFinite(idx) || !STREET_ECONOMY_CATALOG[idx]) return;
    const tpl = STREET_ECONOMY_CATALOG[idx];
    const d = tpl.itemData;
    setCategory(tpl.category);
    setItemName(tpl.itemName);
    setItemType(tpl.itemType);
    setPrice(String(tpl.price));
    setDescription(tpl.description);
    setImageUrl(tpl.imageUrl || '');
    setGraphicId(d.graphicId || resolveGraphicIdForItem(tpl.itemName, tpl.category));
    setIsAvailable(tpl.isAvailable);
    setWeightKg(d.weightKg !== undefined ? String(d.weightKg) : '1.0');
    setRarity(d.rarity || 'Standard');
    if (d.damage) setDamage(d.damage);
    if (d.weaponType) setWeaponType(d.weaponType);
    if (d.magazineCapacity !== undefined) setMagazineCapacity(String(d.magazineCapacity));
    if (d.range) setRange(d.range);
    if (d.rof !== undefined) setRof(String(d.rof));
    setCaliber(d.caliber || '');
    setAttachmentsText(d.availableAttachments ? d.availableAttachments.join(', ') : '');
    setReqSkill(d.requirements?.skill || '');
    if (d.stoppingPower !== undefined) setStoppingPower(String(d.stoppingPower));
    if (d.armorType) setArmorType(d.armorType);
    if (d.armorPenalty !== undefined) setArmorPenalty(String(d.armorPenalty));
    if (d.humanityLoss !== undefined) setHumanityLoss(String(d.humanityLoss));
    if (d.installationRequirement) setInstallReq(d.installationRequirement);
    if (d.cyberwareSlot) setCyberwareSlot(d.cyberwareSlot);
    if (d.bodySystem) setBodySystem(d.bodySystem);
    setTopSpeed(d.topSpeed || '');
    setSeats(d.seats !== undefined ? String(d.seats) : '');
    setEffect(d.effect || '');
    setDuration(d.duration || '');
    setStyleName(d.style || '');
    setCustomPropsText(
      d.customProperties
        ? Object.entries(d.customProperties)
            .map(([k, v]) => `${k}: ${v}`)
            .join('\n')
        : ''
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImg(true);
    setLocalError(null);
    const res = await uploadMarketplaceImage(campaignId, file);
    setIsUploadingImg(false);
    if (res.error) {
      setLocalError(res.error);
    } else if (res.url) {
      setImageUrl(res.url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!itemName.trim()) {
      setLocalError('Item name is required.');
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setLocalError('Price must be 0 or higher.');
      return;
    }

    const customProperties: Record<string, string> = {};
    customPropsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          const k = line.slice(0, colonIdx).trim();
          const v = line.slice(colonIdx + 1).trim();
          if (k && v) customProperties[k] = v;
        } else {
          customProperties[line] = 'Included';
        }
      });

    const parsedWeight = Math.max(0, parseFloat(weightKg) || 0.5);

    const existingData = editingItem?.itemData || {};
    const itemData: CampaignMarketplaceItemData = {
      ...existingData,
      category,
      graphicId,
      rarity: rarity.trim() || 'Standard',
      weightKg: parsedWeight,
      isHomebrew: editingItem ? Boolean(existingData.isHomebrew) : true,
      ...(sourceBook.trim() ? { sourceBook: sourceBook.trim() } : {}),
      ...(marketShelfCategory ? { marketShelfCategory } : {}),
      customProperties: Object.keys(customProperties).length > 0 ? customProperties : undefined,
    };
    if (!marketShelfCategory && 'marketShelfCategory' in itemData) {
      delete itemData.marketShelfCategory;
    }

    if (category === 'weapons') {
      itemData.damage = damage.trim() || '3D6';
      itemData.weaponType = weaponType.trim() || itemType.trim() || 'Weapon';
      itemData.magazineCapacity = magazineCapacity.trim() || '12';
      itemData.range = range.trim() || 'Medium';
      itemData.rof = Math.max(1, parseInt(rof, 10) || 1);
      if (caliber.trim()) itemData.caliber = caliber.trim();
      itemData.availableAttachments = attachmentsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (reqSkill.trim()) {
        itemData.requirements = { skill: reqSkill.trim() };
      }
    } else if (category === 'armor') {
      itemData.stoppingPower = Math.max(0, parseInt(stoppingPower, 10) || 0);
      itemData.armorType = armorType.trim() || 'Body Armor';
      itemData.armorPenalty = parseInt(armorPenalty, 10) || 0;
    } else if (category === 'cyberware') {
      itemData.humanityLoss = humanityLoss.trim() || '0';
      itemData.installationRequirement = installReq.trim() || 'Ripperdoc / Clinic';
      itemData.cyberwareSlot = cyberwareSlot.trim() || 'Internal';
      itemData.bodySystem = bodySystem || 'internalCyberware';
      if (effect.trim()) itemData.effect = effect.trim();
    } else if (category === 'vehicles') {
      if (topSpeed.trim()) itemData.topSpeed = topSpeed.trim();
      if (seats.trim()) itemData.seats = seats.trim();
      if (effect.trim()) itemData.effect = effect.trim();
    } else {
      if (effect.trim()) itemData.effect = effect.trim();
      if (duration.trim()) itemData.duration = duration.trim();
      if (styleName.trim()) itemData.style = styleName.trim();
    }

    await onSave(
      {
        itemName: itemName.trim(),
        itemType: itemType.trim() || category.toUpperCase(),
        category,
        description: description.trim(),
        price: Math.round(parsedPrice),
        itemData,
        imageUrl: imageUrl.trim() || null,
        isAvailable,
      },
      editingItem?.id
    );
  };

  const displayError = localError || errorMessage;

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2, 2, 6, 0.88)',
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <form
        className="cyber-modal-dialog"
        onSubmit={handleSubmit}
        style={{
          width: 'min(100%, 720px)',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#0a0a10',
          border: '1.5px solid var(--red-neon)',
          boxShadow: '0 0 32px var(--red-tint-strong)',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid var(--red-tint-border)', paddingBottom: '10px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 900, color: '#ffffff', margin: 0, letterSpacing: '1.4px' }}>
            {editingItem ? `✎ EDIT CATALOG ITEM: ${editingItem.itemName.toUpperCase()}` : '+ CREATE HOMEBREW / CATALOG ITEM'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '4px 10px', cursor: 'pointer' }}
          >
            ✕ CLOSE
          </button>
        </div>

        {!editingItem && (
          <div style={{ background: 'rgba(0, 240, 255, 0.06)', border: '1px solid rgba(0, 240, 255, 0.3)', padding: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#00f0ff', fontWeight: 700 }}>
              QUICK-FILL PRESET:
            </span>
            <select
              defaultValue=""
              onChange={(e) => applyQuickTemplate(e.target.value)}
              style={{ ...inputStyle, flex: 1, minWidth: '200px', borderColor: 'rgba(0, 240, 255, 0.4)' }}
            >
              <option value="">-- Optional Cyberpunk RED Street Economy Preset --</option>
              {STREET_ECONOMY_CATALOG.map((tpl, i) => (
                <option key={tpl.itemName} value={String(i)}>
                  [{tpl.category.toUpperCase()}] {tpl.itemName} ({tpl.price.toLocaleString()} eb)
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Core Metadata */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
          <div>
            <label style={labelStyle}>CATEGORY</label>
            <select
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value as MarketplaceCategoryKey;
                setCategory(nextCat);
                setGraphicId(resolveGraphicIdForItem(itemName, nextCat));
              }}
              style={inputStyle}
            >
              {MARKETPLACE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>ITEM NAME *</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Malorian Arms 3516"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>ITEM TYPE *</label>
            <input
              type="text"
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              placeholder="e.g. Heavy Pistol / Light Armor"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>PRICE (eb) *</label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              style={{ ...inputStyle, color: '#ffb700', fontWeight: 800 }}
            />
          </div>
        </div>

        <div>
          <label style={labelStyle}>SHORT DESCRIPTION</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the item, tactical utility, and street reputation..."
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        {/* Image Selection / Upload */}
        <div style={{ background: 'var(--red-tint-xs)', border: '1px solid var(--red-tint-strong)', padding: '12px', display: 'grid', gridTemplateColumns: '96px 1fr', gap: '12px', alignItems: 'center' }}>
          <div style={{ width: '96px', height: '82px', background: '#050508', border: '1px solid var(--red-tint-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: '4px' }}>
            {imageUrl ? (
              <img src={imageUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <ItemGraphic id={graphicId} style={{ width: '90%', height: '90%' }} />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              <div>
                <label style={labelStyle}>VECTOR ICON PRESET</label>
                <select
                  value={graphicId}
                  onChange={(e) => setGraphicId(e.target.value)}
                  style={inputStyle}
                >
                  {MARKETPLACE_GRAPHIC_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>OR CUSTOM IMAGE URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... (optional)"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ background: 'rgba(0, 240, 255, 0.14)', border: '1px solid #00f0ff', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '11.5px', fontWeight: 700, padding: '5px 10px', cursor: 'pointer' }}>
                {isUploadingImg ? 'UPLOADING...' : '⬆ UPLOAD IMAGE FILE'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={isUploadingImg}
                  style={{ display: 'none' }}
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  style={{ background: 'transparent', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px 10px', cursor: 'pointer' }}
                >
                  USE VECTOR ICON INSTEAD
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category-Specific Technical Properties */}
        <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '12px', color: '#00f0ff', fontWeight: 800, letterSpacing: '1px' }}>
            {category.toUpperCase()} TECHNICAL SPECIFICATIONS
          </div>

          {category === 'weapons' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>DAMAGE</label>
                  <input type="text" value={damage} onChange={(e) => setDamage(e.target.value)} placeholder="4D6" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>WEAPON TYPE</label>
                  <input type="text" value={weaponType} onChange={(e) => setWeaponType(e.target.value)} placeholder="Heavy Pistol" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>MAGAZINE CAPACITY</label>
                  <input type="text" value={magazineCapacity} onChange={(e) => setMagazineCapacity(e.target.value)} placeholder="12" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>ROF</label>
                  <input type="number" min={1} value={rof} onChange={(e) => setRof(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>RANGE</label>
                  <input type="text" value={range} onChange={(e) => setRange(e.target.value)} placeholder="Medium (0-25m)" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>CALIBER</label>
                  <input type="text" value={caliber} onChange={(e) => setCaliber(e.target.value)} placeholder="12mm / 5.56" style={inputStyle} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>AVAILABLE ATTACHMENTS (comma-separated)</label>
                  <input type="text" value={attachmentsText} onChange={(e) => setAttachmentsText(e.target.value)} placeholder="Smartgun Link, Suppressor, Extended Mag" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>WEAPON SKILL</label>
                  <input type="text" value={reqSkill} onChange={(e) => setReqSkill(e.target.value)} placeholder="Handgun / Shoulder Arms" style={inputStyle} />
                </div>
              </div>
            </>
          )}

          {category === 'armor' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              <div>
                <label style={labelStyle}>STOPPING POWER (SP)</label>
                <input type="number" min={0} value={stoppingPower} onChange={(e) => setStoppingPower(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>ARMOR TYPE</label>
                <select value={armorType} onChange={(e) => setArmorType(e.target.value)} style={inputStyle}>
                  <option value="Body Armor">Body Armor</option>
                  <option value="Head Armor">Head Armor</option>
                  <option value="Ballistic Shield">Ballistic Shield</option>
                  <option value="Subdermal / Weave">Subdermal / Weave</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>STAT PENALTY</label>
                <input type="number" value={armorPenalty} onChange={(e) => setArmorPenalty(e.target.value)} placeholder="0 or -2" style={inputStyle} />
              </div>
            </div>
          )}

          {category === 'cyberware' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
              <div>
                <label style={labelStyle}>HUMANITY LOSS</label>
                <input type="text" value={humanityLoss} onChange={(e) => setHumanityLoss(e.target.value)} placeholder="7 (2D6)" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>INSTALLATION REQUIREMENT</label>
                <input type="text" value={installReq} onChange={(e) => setInstallReq(e.target.value)} placeholder="Clinic / Neural Link Required" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>CYBERWARE SLOT</label>
                <input type="text" value={cyberwareSlot} onChange={(e) => setCyberwareSlot(e.target.value)} placeholder="Neuralware / Cybereye" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>ANATOMY BODY SYSTEM</label>
                <select value={bodySystem} onChange={(e) => setBodySystem(e.target.value)} style={inputStyle}>
                  <option value="neuralLink">Neuralware (Neural Link)</option>
                  <option value="cyberaudioSuite">Cyberaudio Suite</option>
                  <option value="rightCybereye">Right Cybereye</option>
                  <option value="leftCybereye">Left Cybereye</option>
                  <option value="rightCyberarm">Right Cyberarm</option>
                  <option value="leftCyberarm">Left Cyberarm</option>
                  <option value="rightCyberleg">Right Cyberleg</option>
                  <option value="leftCyberleg">Left Cyberleg</option>
                  <option value="internalCyberware">Internal Cyberware</option>
                  <option value="externalCyberware">External Cyberware</option>
                  <option value="fashionware">Fashionware</option>
                  <option value="borgware">Borgware / FBC</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>GAME EFFECT</label>
                <input type="text" value={effect} onChange={(e) => setEffect(e.target.value)} placeholder="+2 Initiative, Low-light..." style={inputStyle} />
              </div>
            </div>
          )}

          {category === 'vehicles' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
              <div>
                <label style={labelStyle}>TOP SPEED</label>
                <input type="text" value={topSpeed} onChange={(e) => setTopSpeed(e.target.value)} placeholder="240 km/h" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>SEATS / CREW</label>
                <input type="text" value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="2" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>SPECIAL FEATURES</label>
                <input type="text" value={effect} onChange={(e) => setEffect(e.target.value)} placeholder="CrystalDome, Nitrous..." style={inputStyle} />
              </div>
            </div>
          )}

          {!['weapons', 'armor', 'cyberware', 'vehicles'].includes(category) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
              <div>
                <label style={labelStyle}>EFFECT / UTILITY</label>
                <input type="text" value={effect} onChange={(e) => setEffect(e.target.value)} placeholder="Stat bonus, tool function..." style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>DURATION / CHARGES</label>
                <input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="1 hour / 10 charges" style={inputStyle} />
              </div>
              {category === 'clothing' && (
                <div>
                  <label style={labelStyle}>FASHION STYLE</label>
                  <input type="text" value={styleName} onChange={(e) => setStyleName(e.target.value)} placeholder="Urban Flash / Businesswear" style={inputStyle} />
                </div>
              )}
            </div>
          )}

          {/* Shared Optional Specs + Availability */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px', alignItems: 'start' }}>
            <div>
              <label style={labelStyle}>WEIGHT (kg)</label>
              <input type="number" step="0.1" min={0} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>PRICE CATEGORY (MARKET TIER)</label>
              <select
                value={rarity}
                onChange={(e) => {
                  const chosen = e.target.value;
                  setRarity(chosen);
                  const meta = MARKET_PRICE_CATEGORIES.find((c) => c.label === chosen);
                  if (meta && (!editingItem || chosen === 'Super Luxury' ? Number(price) < meta.referencePrice : true)) {
                    setPrice(String(meta.referencePrice));
                  }
                }}
                style={inputStyle}
              >
                {MARKET_PRICE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.label}>
                    {cat.label} ({cat.displayPrice})
                  </option>
                ))}
              </select>
              {rarity === 'Super Luxury' && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffd27d', marginTop: '3px' }}>
                  Super Luxury starts at 10,000 eb — enter any higher custom price above.
                </div>
              )}
            </div>
            <div>
              <label style={labelStyle}>24H SHELF / SOURCE TAG</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <select
                  value={marketShelfCategory}
                  onChange={(e) => setMarketShelfCategory(e.target.value)}
                  style={inputStyle}
                  aria-label="24 Hour Market shelf category"
                >
                  <option value="">24H Shelf: Auto</option>
                  <option value="weapons_armor">Weapons &amp; Armor</option>
                  <option value="personal_electronics">Personal Electronics</option>
                  <option value="survival_gear">Survival Gear</option>
                  <option value="cyberware">Cyberware</option>
                  <option value="clothing_fashionware">Clothing &amp; Fashion</option>
                  <option value="food_drugs">Food &amp; Drugs</option>
                </select>
                <input
                  type="text"
                  value={sourceBook}
                  onChange={(e) => setSourceBook(e.target.value)}
                  placeholder="Homebrew / CP:R"
                  style={inputStyle}
                  aria-label="Source book or homebrew label"
                />
              </div>
            </div>
            <div>
              <label style={labelStyle}>EXTRA PROPERTIES (Key: Value per line)</label>
              <textarea
                rows={2}
                value={customPropsText}
                onChange={(e) => setCustomPropsText(e.target.value)}
                placeholder="e.g. Concealable: Yes"
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: isAvailable ? '#00ff88' : '#ffb700', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            style={{ accentColor: 'var(--red-neon)' }}
          />
          <span>LISTING AVAILABLE FOR PLAYERS TO BROWSE &amp; PURCHASE</span>
        </label>

        {displayError && (
          <div style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-neon)', padding: '9px 12px', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
            ⚠ {displayError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: '#d4d4e4', fontFamily: 'var(--font-mono)', fontSize: '12.5px', fontWeight: 700, padding: '9px 16px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
          >
            CANCEL
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isUploadingImg}
            style={{ background: 'var(--red-neon)', border: '1.5px solid var(--accent-highlight)', color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '13.5px', fontWeight: 800, padding: '9px 20px', cursor: isSubmitting ? 'not-allowed' : 'pointer', letterSpacing: '1.2px' }}
          >
            {isSubmitting ? 'SAVING...' : editingItem ? 'SAVE LISTING CHANGES' : 'CREATE LISTING'}
          </button>
        </div>
      </form>
    </div>
  );
};
