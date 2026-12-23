import React, { useMemo, useState } from 'react';
import { CompleteCharacter } from '../../types/character';
import { CampaignMarketplaceItem, MarketplaceItemInput } from '../../types/campaign';
import {
  CyberneticEffectDefinition,
  CyberneticEffectStackingRule,
  CyberneticEffectType,
  CyberneticsBodySystem,
  DynamicSlotTargetKey,
  HomebrewAttributeRequirement,
  HomebrewCyberneticDefinition,
} from '../../types/cybernetics';
import { BODY_SYSTEM_DEFINITIONS } from '../../utils/cyberneticsRules';
import {
  SLOT_TARGET_METADATA,
  VALID_ATTRIBUTE_TARGETS,
  VALID_SECONDARY_STAT_TARGETS,
  previewHomebrewImpact,
} from '../../utils/cyberneticEffectProcessor';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { HudActionButton } from './CyberneticsModals';

interface HomebrewCyberneticModalProps {
  character: CompleteCharacter | null;
  editingItem?: CampaignMarketplaceItem | null;
  isBusy: boolean;
  onClose: () => void;
  onSave: (input: MarketplaceItemInput, existingItemId?: string) => Promise<void>;
}

const ANATOMICAL_SYSTEM_OPTIONS: {
  id: CyberneticsBodySystem;
  label: string;
  defaultSlotCategory: DynamicSlotTargetKey;
}[] = [
  { id: 'neuralLink', label: 'Frontal Cortex / Nervous System (Neural Link)', defaultSlotCategory: 'neuralLink' },
  { id: 'rightCybereye', label: 'Face / Optics (Right Cybereye)', defaultSlotCategory: 'cybereyes' },
  { id: 'leftCybereye', label: 'Face / Optics (Left Cybereye)', defaultSlotCategory: 'cybereyes' },
  { id: 'cyberaudioSuite', label: 'Face / Auditory (Cyberaudio Suite)', defaultSlotCategory: 'cyberaudioSuite' },
  { id: 'rightCyberarm', label: 'Arms & Hands (Right Cyberarm)', defaultSlotCategory: 'cyberarms' },
  { id: 'leftCyberarm', label: 'Arms & Hands (Left Cyberarm)', defaultSlotCategory: 'cyberarms' },
  { id: 'rightCyberleg', label: 'Legs (Right Cyberleg)', defaultSlotCategory: 'cyberlegs' },
  { id: 'leftCyberleg', label: 'Legs (Left Cyberleg)', defaultSlotCategory: 'cyberlegs' },
  { id: 'internalCyberware', label: 'Circulatory / Organs (Internal Cyberware)', defaultSlotCategory: 'internalCyberware' },
  { id: 'externalCyberware', label: 'Integumentary System (External / Skin Armor)', defaultSlotCategory: 'externalCyberware' },
  { id: 'fashionware', label: 'Fashionware (0 HL Aesthetic Mods)', defaultSlotCategory: 'fashionware' },
  { id: 'borgware', label: 'Skeleton / Heavy Frame (Borgware)', defaultSlotCategory: 'borgware' },
];

const GRAPHIC_ICONS = [
  { id: 'smart-glasses', label: 'Optics / Cranial' },
  { id: 'data-chip', label: 'Neural / Chipware' },
  { id: 'combat-knife', label: 'Cyberweapon / Blade' },
  { id: 'tactical-vest', label: 'Armor / Borgware Frame' },
  { id: 'stamina-booster', label: 'Biomedical / Internal' },
  { id: 'medkit', label: 'Medscanner / Recovery' },
  { id: 'lockpick', label: 'Limb / Tech Tool' },
];

const DEFAULT_CHAR_FALLBACK: CompleteCharacter = {
  id: 'preview',
  lastModified: '',
  profile: { name: 'Preview Subject', handle: '', role: 'Solo', roleAbility: '', roleAbilityRank: 4, portraitUrl: '', notes: '' },
  stats: {
    INT: 6,
    REF: 7,
    DEX: 6,
    TECH: 6,
    COOL: 6,
    WILL: 6,
    LUCK: 6,
    MOVE: 6,
    BODY: 6,
    EMP: 6,
    currentLuck: 6,
    currentHp: 40,
    maxHp: 40,
    seriouslyWounded: 20,
    deathSave: 6,
    humanity: 60,
    maxHumanity: 60,
    criticalInjuries: '',
    addictions: '',
  },
  skills: [],
  weapons: [],
  armor: { head: { name: 'None', sp: 0, penalty: 0 }, body: { name: 'None', sp: 0, penalty: 0 }, shield: { name: 'None', sp: 0 } },
  lifepath: {
    culturalOrigins: '',
    personality: '',
    clothingStyle: '',
    hairstyle: '',
    valueMost: '',
    feelingsAboutPeople: '',
    mostValuedPerson: '',
    mostValuedPossession: '',
    familyBackground: '',
    childhoodEnvironment: '',
    familyCrisis: '',
    lifeGoals: '',
    friends: [],
    tragicLoveAffairs: [],
    enemies: [],
    roleSpecificLifepath: '',
    aliases: '',
    improvementPoints: 0,
    reputation: 0,
    reputationEvents: '',
  },
  cyberware: {
    rightCybereye: { installed: false, name: 'Right Cybereye', data: '', slots: [] },
    leftCybereye: { installed: false, name: 'Left Cybereye', data: '', slots: [] },
    cyberaudioSuite: { installed: false, name: 'Cyberaudio Suite', data: '', slots: [] },
    rightCyberarm: { installed: false, name: 'Right Cyberarm', data: '', slots: [] },
    leftCyberarm: { installed: false, name: 'Left Cyberarm', data: '', slots: [] },
    neuralLink: { installed: false, name: 'Neural Link', data: '', slots: [] },
    rightCyberleg: { installed: false, name: 'Right Cyberleg', data: '', slots: [] },
    leftCyberleg: { installed: false, name: 'Left Cyberleg', data: '', slots: [] },
    internalCyberware: [],
    externalCyberware: [],
    fashionware: [],
    borgware: [],
  },
  inventory: { gear: [], ammo: [], cash: 5000, fashion: '', housingLocation: '', housingRent: '', lifestyle: '' },
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#07080e',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  padding: '6px 8px',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '10px',
  color: 'var(--cyan)',
  marginBottom: '3px',
  letterSpacing: '0.7px',
  fontWeight: 700,
};

function createInitialDefinition(editingItem?: CampaignMarketplaceItem | null): {
  itemName: string;
  description: string;
  price: number;
  isAvailable: boolean;
  graphicId: string;
  def: HomebrewCyberneticDefinition;
} {
  const existingHb = editingItem?.itemData?.homebrew as HomebrewCyberneticDefinition | undefined;
  if (editingItem && existingHb && existingHb.isHomebrew) {
    return {
      itemName: editingItem.itemName,
      description: editingItem.description,
      price: editingItem.price,
      isAvailable: editingItem.isAvailable,
      graphicId: editingItem.itemData?.graphicId || 'smart-glasses',
      def: JSON.parse(JSON.stringify(existingHb)),
    };
  }

  return {
    itemName: '',
    description: '',
    price: 1000,
    isAvailable: true,
    graphicId: 'smart-glasses',
    def: {
      version: 1,
      isHomebrew: true,
      archived: false,
      visibility: 'campaign',
      cyberneticType: 'standard',
      bodySystem: 'externalCyberware',
      slotCategory: 'externalCyberware',
      manufacturer: 'Homebrew Clinic',
      rarity: 'Rare',
      slotsRequired: 1,
      compatibleSystems: ['externalCyberware'],
      requiredCybernetics: [],
      requiredAttributes: [],
      restrictionNote: 'Clinic / Hospital',
      humanityConfig: {
        amount: 7,
        label: '7 (2D6)',
        mode: 'standard_formula',
      },
      armorConfig: {
        grantsArmor: false,
        sp: 0,
        coverage: 'body',
        armorType: 'Subdermal Plating',
        stacking: 'non_stacking',
      },
      effects: [],
    },
  };
}

export const HomebrewCyberneticModal: React.FC<HomebrewCyberneticModalProps> = ({
  character,
  editingItem,
  isBusy,
  onClose,
  onSave,
}) => {
  const init = useMemo(() => createInitialDefinition(editingItem), [editingItem]);

  const [itemName, setItemName] = useState(init.itemName);
  const [description, setDescription] = useState(init.description);
  const [price, setPrice] = useState<number>(init.price);
  const [isAvailable, setIsAvailable] = useState<boolean>(init.isAvailable);
  const [graphicId, setGraphicId] = useState<string>(init.graphicId);
  const [def, setDef] = useState<HomebrewCyberneticDefinition>(init.def);
  const [reqCyberText, setReqCyberText] = useState(init.def.requiredCybernetics.join(', '));
  const [newAttrStat, setNewAttrStat] = useState<HomebrewAttributeRequirement['stat']>('BODY');
  const [newAttrMin, setNewAttrMin] = useState<number>(6);

  const previewChar = character || DEFAULT_CHAR_FALLBACK;

  const preview = useMemo(
    () => previewHomebrewImpact(previewChar, itemName, price, description, def),
    [previewChar, itemName, price, description, def]
  );

  // Quick GM Templates
  const applyPresetMultiOptic = () => {
    setItemName('MultiOptic Mount (Homebrew)');
    setDescription('Borgware cranial ocular array allowing up to +5 additional Cybereyes beyond the base 2.');
    setPrice(5000);
    setGraphicId('smart-glasses');
    setReqCyberText('');
    setDef({
      ...def,
      cyberneticType: 'borgware',
      bodySystem: 'borgware',
      slotCategory: 'borgware',
      manufacturer: 'Zetatech Custom',
      rarity: 'Rare',
      slotsRequired: 1,
      compatibleSystems: ['borgware'],
      requiredCybernetics: [],
      requiredAttributes: [],
      restrictionNote: 'Hospital Installation',
      humanityConfig: { amount: 14, label: '14 (4D6)', mode: 'standard_formula' },
      armorConfig: { grantsArmor: false, sp: 0, coverage: 'none', armorType: 'None', stacking: 'non_stacking' },
      effects: [
        {
          id: `eff_${Date.now()}`,
          type: 'expand_slot_capacity',
          target: 'cybereyes',
          value: 5,
          stackingRule: 'stack',
          condition: 'always',
          enabled: true,
        },
      ],
    });
  };

  const applyPresetDermalPlating = () => {
    setItemName('Reinforced Dermal Plating');
    setDescription('Custom layered ballistic carapace bonded to dermis granting SP 13 body armor.');
    setPrice(2500);
    setGraphicId('tactical-vest');
    setReqCyberText('');
    setDef({
      ...def,
      cyberneticType: 'standard',
      bodySystem: 'externalCyberware',
      slotCategory: 'externalCyberware',
      manufacturer: 'Dynalar BioPlating',
      rarity: 'Rare',
      slotsRequired: 1,
      compatibleSystems: ['externalCyberware'],
      requiredCybernetics: [],
      requiredAttributes: [],
      restrictionNote: 'Hospital Installation',
      humanityConfig: { amount: 14, label: '14 (4D6)', mode: 'standard_formula' },
      armorConfig: { grantsArmor: true, sp: 13, coverage: 'both', armorType: 'Subdermal Carapace', stacking: 'non_stacking' },
      effects: [],
    });
  };

  const addEffect = () => {
    const newEff: CyberneticEffectDefinition = {
      id: `eff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: def.cyberneticType === 'borgware' ? 'expand_slot_capacity' : 'attribute_modifier',
      target: def.cyberneticType === 'borgware' ? 'cybereyes' : 'BODY',
      value: def.cyberneticType === 'borgware' ? 2 : 1,
      stackingRule: 'stack',
      condition: 'always',
      enabled: true,
    };
    setDef((prev) => ({ ...prev, effects: [...prev.effects, newEff] }));
  };

  const updateEffect = (idx: number, patch: Partial<CyberneticEffectDefinition>) => {
    setDef((prev) => ({
      ...prev,
      effects: prev.effects.map((e, i) => (i === idx ? { ...e, ...patch } : e)),
    }));
  };

  const removeEffect = (idx: number) => {
    setDef((prev) => ({
      ...prev,
      effects: prev.effects.filter((_, i) => i !== idx),
    }));
  };

  const toggleCompatibleSystem = (sys: CyberneticsBodySystem) => {
    setDef((prev) => {
      const exists = prev.compatibleSystems.includes(sys);
      const next = exists
        ? prev.compatibleSystems.filter((s) => s !== sys)
        : [...prev.compatibleSystems, sys];
      return { ...prev, compatibleSystems: next };
    });
  };

  const handleSave = async () => {
    if (!preview.validation.valid) return;
    const reqCybers = reqCyberText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const finalDef: HomebrewCyberneticDefinition = {
      ...def,
      requiredCybernetics: reqCybers,
    };

    const armorPart = finalDef.armorConfig.grantsArmor
      ? `SP ${finalDef.armorConfig.sp} (${finalDef.armorConfig.coverage})`
      : undefined;

    const payload: MarketplaceItemInput = {
      itemName: itemName.trim(),
      itemType:
        finalDef.cyberneticType === 'borgware' ? 'Borgware [Homebrew]' : 'Cyberware [Homebrew]',
      category: 'cyberware',
      description: description.trim() || `${itemName.trim()} custom campaign cyberware.`,
      price: Math.max(0, Math.round(price)),
      imageUrl: editingItem?.imageUrl ?? null,
      isAvailable: finalDef.visibility === 'gm_only' ? false : isAvailable,
      itemData: {
        category: 'cyberware',
        graphicId,
        rarity: finalDef.rarity || 'Rare',
        humanityLoss: finalDef.humanityConfig.label || String(finalDef.humanityConfig.amount),
        installationRequirement: finalDef.restrictionNote || 'Clinic / Ripperdoc',
        cyberwareSlot:
          finalDef.cyberneticType === 'borgware'
            ? 'Borgware'
            : BODY_SYSTEM_DEFINITIONS.find((d) => d.id === finalDef.bodySystem)?.title || finalDef.bodySystem,
        effect: armorPart || description.trim() || undefined,
        isHomebrew: true,
        homebrew: finalDef,
        effects: finalDef.effects,
        customProperties: {
          Classification: 'Homebrew',
          Manufacturer: finalDef.manufacturer || 'Custom',
          'Body System': finalDef.bodySystem,
        },
      },
    };

    await onSave(payload, editingItem?.id);
  };

  const expandCapacityEffects = def.effects.filter((e) => e.enabled && e.type === 'expand_slot_capacity');

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(3, 4, 8, 0.9)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="cyber-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '1120px',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: 'rgba(10, 11, 18, 0.98)',
          border: '1.5px solid var(--red-bright)',
          boxShadow: '0 0 42px var(--red-tint-strong), inset 0 0 28px rgba(0, 240, 255, 0.05)',
          padding: '18px 22px',
          position: 'relative',
          color: '#ffffff',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.5px' }}>
              GM DATA-DRIVEN CYBERWARE ARCHITECT // UNIVERSAL EFFECT ENGINE
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: '19px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
              {editingItem ? `EDIT HOMEBREW: ${editingItem.itemName.toUpperCase()}` : 'CREATE HOMEBREW CYBERNETIC'}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {!editingItem && (
              <>
                <HudActionButton variant="secondary" size="sm" onClick={applyPresetMultiOptic}>
                  TEMPLATE: MULTIOPTIC (+5 EYES)
                </HudActionButton>
                <HudActionButton variant="secondary" size="sm" onClick={applyPresetDermalPlating}>
                  TEMPLATE: DERMAL PLATING
                </HudActionButton>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#fff',
                padding: '4px 10px',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* 2-Column Body: Form + Live Preview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '16px', alignItems: 'start' }}>
          {/* LEFT: SECTIONS A-E */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* SECTION A: BASIC INFORMATION */}
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid var(--red-tint-strong)', padding: '12px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--red-bright)', marginBottom: '8px' }}>
                A. BASIC INFORMATION
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>CYBERNETIC NAME *</label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g., MultiOptic Mount, Reinforced Dermal Plating..."
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>CYBERNETIC TYPE</label>
                  <select
                    value={def.cyberneticType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'standard' | 'borgware';
                      setDef((prev) => ({
                        ...prev,
                        cyberneticType: nextType,
                        bodySystem: nextType === 'borgware' ? 'borgware' : prev.bodySystem,
                        compatibleSystems:
                          nextType === 'borgware' ? ['borgware'] : prev.compatibleSystems,
                      }));
                    }}
                    style={inputStyle}
                  >
                    <option value="standard">Standard Cyberware</option>
                    <option value="borgware">Borgware (Heavy / Capacity Expansion)</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>PRIMARY BODY SYSTEM</label>
                  <select
                    value={def.bodySystem}
                    onChange={(e) => {
                      const sys = e.target.value as CyberneticsBodySystem;
                      const match = ANATOMICAL_SYSTEM_OPTIONS.find((o) => o.id === sys);
                      setDef((prev) => ({
                        ...prev,
                        bodySystem: sys,
                        slotCategory: match?.defaultSlotCategory || sys,
                        compatibleSystems: prev.compatibleSystems.includes(sys)
                          ? prev.compatibleSystems
                          : [...prev.compatibleSystems, sys],
                      }));
                    }}
                    style={inputStyle}
                  >
                    {ANATOMICAL_SYSTEM_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>PRICE (EB)</label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>ICON</label>
                  <select value={graphicId} onChange={(e) => setGraphicId(e.target.value)} style={inputStyle}>
                    {GRAPHIC_ICONS.map((ic) => (
                      <option key={ic.id} value={ic.id}>
                        {ic.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>MANUFACTURER</label>
                  <input
                    type="text"
                    value={def.manufacturer}
                    onChange={(e) => setDef((prev) => ({ ...prev, manufacturer: e.target.value }))}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>RARITY</label>
                  <select
                    value={def.rarity}
                    onChange={(e) => setDef((prev) => ({ ...prev, rarity: e.target.value }))}
                    style={inputStyle}
                  >
                    {['Common', 'Standard', 'Rare', 'Iconic', 'Legendary'].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>VISIBILITY</label>
                  <select
                    value={def.visibility}
                    onChange={(e) =>
                      setDef((prev) => ({
                        ...prev,
                        visibility: e.target.value as 'campaign' | 'gm_only',
                      }))
                    }
                    style={inputStyle}
                  >
                    <option value="campaign">Campaign (GM + Players)</option>
                    <option value="gm_only">GM Only (Hidden from Players)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '14px' }}>
                  <input
                    id="hb_avail_chk"
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    style={{ accentColor: 'var(--red-bright)' }}
                  />
                  <label htmlFor="hb_avail_chk" style={{ fontSize: '11.5px', cursor: 'pointer' }}>
                    Enabled in Marketplace
                  </label>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>DESCRIPTION</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe physical hardware, lore, and surgical behavior..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>
              </div>
            </div>

            {/* SECTION B: INSTALLATION REQUIREMENTS */}
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.16)', padding: '12px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--cyan)', marginBottom: '8px' }}>
                B. INSTALLATION REQUIREMENTS
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>TARGET SLOT CATEGORY</label>
                  <select
                    value={def.slotCategory}
                    onChange={(e) =>
                      setDef((prev) => ({
                        ...prev,
                        slotCategory: e.target.value as DynamicSlotTargetKey,
                      }))
                    }
                    style={inputStyle}
                  >
                    {(Object.keys(SLOT_TARGET_METADATA) as DynamicSlotTargetKey[]).map((key) => (
                      <option key={key} value={key}>
                        {SLOT_TARGET_METADATA[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>REQUIRED SLOTS COUNT</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={def.slotsRequired}
                    onChange={(e) =>
                      setDef((prev) => ({ ...prev, slotsRequired: Math.max(1, Number(e.target.value) || 1) }))
                    }
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>REQUIRED EXISTING CYBERNETICS (COMMA SEPARATED)</label>
                  <input
                    type="text"
                    value={reqCyberText}
                    onChange={(e) => setReqCyberText(e.target.value)}
                    placeholder="e.g., Neural Link, Chipware Socket, Grafted Muscle"
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>COMPATIBLE BODY SYSTEMS</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {BODY_SYSTEM_DEFINITIONS.map((sys) => {
                      const active = def.compatibleSystems.includes(sys.id);
                      return (
                        <button
                          key={sys.id}
                          type="button"
                          onClick={() => toggleCompatibleSystem(sys.id)}
                          style={{
                            fontSize: '9.5px',
                            padding: '3px 7px',
                            fontFamily: 'var(--font-mono)',
                            cursor: 'pointer',
                            background: active ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${active ? 'var(--cyan)' : 'rgba(255,255,255,0.18)'}`,
                            color: active ? 'var(--cyan)' : 'rgba(255,255,255,0.65)',
                          }}
                        >
                          {sys.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>ATTRIBUTE PREREQUISITES</label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    {def.requiredAttributes.map((req, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: '10.5px',
                          background: 'rgba(255, 183, 0, 0.14)',
                          border: '1px solid #ffb700',
                          color: '#ffb700',
                          padding: '2px 7px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        {req.stat} ≥ {req.min}
                        <button
                          type="button"
                          onClick={() =>
                            setDef((p) => ({
                              ...p,
                              requiredAttributes: p.requiredAttributes.filter((_, i) => i !== idx),
                            }))
                          }
                          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <select
                      value={newAttrStat}
                      onChange={(e) => setNewAttrStat(e.target.value as HomebrewAttributeRequirement['stat'])}
                      style={{ ...inputStyle, width: '100px' }}
                    >
                      {(['BODY', 'REF', 'DEX', 'TECH', 'EMP', 'WILL'] as const).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={14}
                      value={newAttrMin}
                      onChange={(e) => setNewAttrMin(Math.max(1, Number(e.target.value) || 1))}
                      style={{ ...inputStyle, width: '75px' }}
                    />
                    <HudActionButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setDef((p) => ({
                          ...p,
                          requiredAttributes: [
                            ...p.requiredAttributes.filter((r) => r.stat !== newAttrStat),
                            { stat: newAttrStat, min: newAttrMin },
                          ],
                        }))
                      }
                    >
                      + REQ STAT
                    </HudActionButton>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION C & D: HUMANITY + ARMOR */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.16)', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent-label)', marginBottom: '8px' }}>
                  C. HUMANITY CONFIG
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  <div>
                    <label style={labelStyle}>HUMANITY LOSS</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={def.humanityConfig.amount}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setDef((p) => ({
                          ...p,
                          humanityConfig: { ...p.humanityConfig, amount: val, label: `${val}` },
                        }));
                      }}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>CALCULATION MODE</label>
                    <select
                      value={def.humanityConfig.mode}
                      onChange={(e) =>
                        setDef((p) => ({
                          ...p,
                          humanityConfig: {
                            ...p.humanityConfig,
                            mode: e.target.value as 'standard_formula' | 'fixed',
                          },
                        }))
                      }
                      style={inputStyle}
                    >
                      <option value="standard_formula">Standard RED (-2 / -4 Max Cap)</option>
                      <option value="fixed">Fixed HL Only (No Max Cap Loss)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.16)', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--cyan)', marginBottom: '8px' }}>
                  D. ARMOR CONFIG
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={def.armorConfig.grantsArmor}
                      onChange={(e) =>
                        setDef((p) => ({
                          ...p,
                          armorConfig: {
                            ...p.armorConfig,
                            grantsArmor: e.target.checked,
                            sp: e.target.checked ? Math.max(1, p.armorConfig.sp || 11) : 0,
                          },
                        }))
                      }
                    />
                    Provides Armor SP
                  </label>
                  {def.armorConfig.grantsArmor && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: '6px' }}>
                        <div>
                          <label style={labelStyle}>SP</label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={def.armorConfig.sp}
                            onChange={(e) =>
                              setDef((p) => ({
                                ...p,
                                armorConfig: { ...p.armorConfig, sp: Math.max(0, Number(e.target.value) || 0) },
                              }))
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>COVERAGE</label>
                          <select
                            value={def.armorConfig.coverage}
                            onChange={(e) =>
                              setDef((p) => ({
                                ...p,
                                armorConfig: {
                                  ...p.armorConfig,
                                  coverage: e.target.value as 'body' | 'head' | 'both',
                                },
                              }))
                            }
                            style={inputStyle}
                          >
                            <option value="both">Body &amp; Head</option>
                            <option value="body">Body Only</option>
                            <option value="head">Head Only</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>STACKING RULE</label>
                        <select
                          value={def.armorConfig.stacking}
                          onChange={(e) =>
                            setDef((p) => ({
                              ...p,
                              armorConfig: {
                                ...p.armorConfig,
                                stacking: e.target.value as 'non_stacking' | 'additive',
                              },
                            }))
                          }
                          style={inputStyle}
                        >
                          <option value="non_stacking">RED Non-Stacking (Highest SP Wins)</option>
                          <option value="additive">Additive Armor Bonus (+SP)</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION E: EFFECT BUILDER */}
            <div style={{ background: 'rgba(255, 183, 0, 0.04)', border: '1px solid rgba(255, 183, 0, 0.4)', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#ffb700' }}>
                  E. MECHANICAL EFFECT BUILDER ({def.effects.length})
                </div>
                <HudActionButton variant="secondary" size="sm" onClick={addEffect}>
                  + ADD EFFECT
                </HudActionButton>
              </div>

              {def.effects.length === 0 ? (
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.58)', padding: '8px 0' }}>
                  No extra mechanical effects added. Click <strong>+ ADD EFFECT</strong> to expand slot capacity, grant attribute/stat bonuses, modify humanity/armor, or add descriptive effects.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {def.effects.map((eff, idx) => (
                    <div
                      key={eff.id}
                      style={{
                        background: 'rgba(6, 7, 12, 0.9)',
                        border: `1px solid ${eff.enabled ? 'rgba(0, 240, 255, 0.35)' : 'rgba(255,255,255,0.12)'}`,
                        padding: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.1fr 70px auto', gap: '6px', alignItems: 'end' }}>
                        <div>
                          <label style={labelStyle}>EFFECT TYPE</label>
                          <select
                            value={eff.type}
                            onChange={(e) => {
                              const nextType = e.target.value as CyberneticEffectType;
                              const defaultTarget =
                                nextType === 'expand_slot_capacity'
                                  ? 'cybereyes'
                                  : nextType === 'armor_modifier'
                                  ? 'both'
                                  : nextType === 'humanity_modifier'
                                  ? 'maxHumanity'
                                  : nextType === 'attribute_modifier'
                                  ? 'BODY'
                                  : nextType === 'stat_modifier'
                                  ? 'initiative'
                                  : nextType === 'requirement_modifier'
                                  ? 'reduce_body_req'
                                  : 'Trait';
                              updateEffect(idx, { type: nextType, target: defaultTarget });
                            }}
                            style={inputStyle}
                          >
                            <option value="expand_slot_capacity">Expand Slot Capacity</option>
                            <option value="armor_modifier">Armor Modifier</option>
                            <option value="humanity_modifier">Humanity Modifier</option>
                            <option value="attribute_modifier">Attribute Modifier</option>
                            <option value="stat_modifier">Secondary Stat Modifier</option>
                            <option value="requirement_modifier">Requirement Modifier</option>
                            <option value="descriptive">Descriptive Only</option>
                          </select>
                        </div>

                        <div>
                          <label style={labelStyle}>TARGET</label>
                          {eff.type === 'expand_slot_capacity' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              {(Object.keys(SLOT_TARGET_METADATA) as DynamicSlotTargetKey[]).map((k) => (
                                <option key={k} value={k}>
                                  {SLOT_TARGET_METADATA[k].label}
                                </option>
                              ))}
                            </select>
                          ) : eff.type === 'armor_modifier' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              <option value="both">Body &amp; Head</option>
                              <option value="body">Body</option>
                              <option value="head">Head</option>
                            </select>
                          ) : eff.type === 'humanity_modifier' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              <option value="maxHumanity">Max Humanity Cap</option>
                              <option value="currentHumanity">Current Humanity</option>
                            </select>
                          ) : eff.type === 'attribute_modifier' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              {VALID_ATTRIBUTE_TARGETS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : eff.type === 'stat_modifier' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              {VALID_SECONDARY_STAT_TARGETS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : eff.type === 'requirement_modifier' ? (
                            <select
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            >
                              <option value="reduce_body_req">Reduce BODY Req</option>
                              <option value="bypass_foundational">Bypass Foundational Req</option>
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={eff.target}
                              onChange={(e) => updateEffect(idx, { target: e.target.value })}
                              style={inputStyle}
                            />
                          )}
                        </div>

                        <div>
                          <label style={labelStyle}>VALUE</label>
                          <input
                            type="number"
                            value={eff.value}
                            onChange={(e) => updateEffect(idx, { value: Number(e.target.value) || 0 })}
                            style={inputStyle}
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => updateEffect(idx, { enabled: !eff.enabled })}
                            style={{
                              padding: '5px 7px',
                              background: eff.enabled ? 'rgba(0,255,136,0.16)' : 'rgba(255,255,255,0.06)',
                              border: `1px solid ${eff.enabled ? '#00ff88' : '#555'}`,
                              color: eff.enabled ? '#00ff88' : '#999',
                              fontSize: '10px',
                              cursor: 'pointer',
                            }}
                          >
                            {eff.enabled ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeEffect(idx)}
                            style={{
                              padding: '5px 7px',
                              background: 'var(--red-tint-sm)',
                              border: '1px solid var(--red-bright)',
                              color: 'var(--accent-label)',
                              fontSize: '10px',
                              cursor: 'pointer',
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                        <select
                          value={eff.stackingRule}
                          onChange={(e) =>
                            updateEffect(idx, {
                              stackingRule: e.target.value as CyberneticEffectStackingRule,
                            })
                          }
                          style={{ ...inputStyle, fontSize: '11px' }}
                        >
                          <option value="stack">Stacking: Cumulative (+Stack)</option>
                          <option value="highest">Stacking: Highest Value Only</option>
                          <option value="unique_per_item">Stacking: Once Per Named Item</option>
                        </select>
                        <input
                          type="text"
                          value={eff.description || ''}
                          onChange={(e) => updateEffect(idx, { description: e.target.value })}
                          placeholder="Condition / effect note (optional)..."
                          style={{ ...inputStyle, fontSize: '11px' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: LIVE MECHANICAL PREVIEW (SAME UNIVERSAL EFFECT PROCESSOR) */}
          <div
            style={{
              background: 'rgba(8, 10, 18, 0.96)',
              border: '1.5px solid rgba(0, 240, 255, 0.45)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              position: 'sticky',
              top: '10px',
            }}
          >
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '8px' }}>
              <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.2px' }}>
                LIVE PROCESSOR PREVIEW // SUBJECT: {previewChar.profile.name.toUpperCase()}
              </div>
              <h3 style={{ margin: '3px 0 0', fontSize: '17px', color: '#fff' }}>
                {itemName.trim() || 'UNNAMED HOMEBREW CYBERWARE'}
              </h3>
              <div style={{ fontSize: '11px', color: '#ffb700', marginTop: '3px' }}>
                {def.cyberneticType.toUpperCase()} // {BODY_SYSTEM_DEFINITIONS.find((d) => d.id === def.bodySystem)?.title} //{' '}
                {price.toLocaleString()} EB
              </div>
            </div>

            {/* Humanity Preview */}
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '9px 10px', border: '1px solid rgba(255,255,255,0.1)', fontSize: '12px' }}>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>HUMANITY IMPACT</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
                <span>Current Humanity:</span>
                <strong>
                  {preview.before.humanitySummary.currentHumanity} →{' '}
                  <span style={{ color: 'var(--accent-label)' }}>{preview.after.humanitySummary.currentHumanity}</span>
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Effective Max Cap:</span>
                <strong>
                  {preview.before.humanitySummary.effectiveMaxHumanity} →{' '}
                  <span style={{ color: '#ffb700' }}>{preview.after.humanitySummary.effectiveMaxHumanity}</span>
                </strong>
              </div>
            </div>

            {/* Armor Preview */}
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '9px 10px', border: '1px solid rgba(255,255,255,0.1)', fontSize: '12px' }}>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>ARMOR SP IMPACT</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
                <span>Body SP:</span>
                <strong style={{ color: 'var(--cyan)' }}>
                  {preview.before.armorSummary.effectiveBodySp} → {preview.after.armorSummary.effectiveBodySp}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Head SP:</span>
                <strong style={{ color: 'var(--cyan)' }}>
                  {preview.before.armorSummary.effectiveHeadSp} → {preview.after.armorSummary.effectiveHeadSp}
                </strong>
              </div>
            </div>

            {/* Dynamic Slot Expansion Preview */}
            <div style={{ background: 'rgba(0, 240, 255, 0.05)', padding: '9px 10px', border: '1px solid rgba(0, 240, 255, 0.28)', fontSize: '12px' }}>
              <div style={{ fontSize: '10px', color: 'var(--cyan)', marginBottom: '4px' }}>SLOT CAPACITY DELTA</div>
              {expandCapacityEffects.length === 0 ? (
                <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.68)' }}>
                  Consumes <strong>{def.slotsRequired}</strong> slot(s) in{' '}
                  <strong>{SLOT_TARGET_METADATA[def.slotCategory]?.label || def.slotCategory}</strong>.
                </div>
              ) : (
                expandCapacityEffects.map((eff) => {
                  const k = eff.target as DynamicSlotTargetKey;
                  const b = preview.before.slotCapacities[k];
                  const a = preview.after.slotCapacities[k];
                  if (!b || !a) return null;
                  return (
                    <div key={eff.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span>{b.label}:</span>
                      <strong style={{ color: '#00ff88' }}>
                        {b.totalCapacity} → {a.totalCapacity} (+{a.totalCapacity - b.totalCapacity})
                      </strong>
                    </div>
                  );
                })
              )}
            </div>

            {/* Attributes & Secondary Modifiers */}
            {(Object.keys(preview.after.attributeModifiers).length > 0 ||
              Object.keys(preview.after.secondaryModifiers).length > 0) && (
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '9px 10px', border: '1px solid rgba(255,255,255,0.1)', fontSize: '11.5px' }}>
                <div style={{ fontSize: '10px', color: '#00ff88', marginBottom: '4px' }}>ACTIVE STAT &amp; ATTRIBUTE BONUSES</div>
                {Object.values(preview.after.attributeModifiers).map((m) => (
                  <div key={m.key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{m.key}:</span>
                    <strong style={{ color: '#00ff88' }}>{m.delta >= 0 ? `+${m.delta}` : m.delta}</strong>
                  </div>
                ))}
                {Object.values(preview.after.secondaryModifiers).map((m) => (
                  <div key={m.key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{m.key}:</span>
                    <strong style={{ color: '#00ff88' }}>{m.delta >= 0 ? `+${m.delta}` : m.delta}</strong>
                  </div>
                ))}
              </div>
            )}

            {/* Validation Status */}
            {preview.validation.valid ? (
              <div style={{ background: 'rgba(0, 255, 136, 0.1)', border: '1px solid #00ff88', padding: '8px 10px', fontSize: '11.5px', color: '#00ff88' }}>
                ✓ Definition validated. Ready to publish to campaign Marketplace.
              </div>
            ) : (
              <div style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-bright)', padding: '8px 10px', fontSize: '11px', color: '#ff8da3' }}>
                <strong>⛔ FIX VALIDATION ISSUES BEFORE SAVING:</strong>
                <ul style={{ margin: '5px 0 0 16px', padding: 0 }}>
                  {preview.validation.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
                CANCEL
              </HudActionButton>
              <HudActionButton
                variant="primary"
                size="sm"
                disabled={isBusy || !preview.validation.valid}
                onClick={() => void handleSave()}
              >
                {isBusy ? 'SAVING...' : editingItem ? 'UPDATE HOMEBREW' : 'PUBLISH HOMEBREW'}
              </HudActionButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
