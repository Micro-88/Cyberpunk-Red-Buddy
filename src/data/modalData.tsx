import React from 'react';
import { ModalContentData } from '../types/cyberpunk';
import { ClassesModalContent } from '../components/organisms/CyberModal/ClassesModalContent';
import { LifepathsModalContent } from '../components/organisms/CyberModal/LifepathsModalContent';
import { RulesModalContent } from '../components/organisms/CyberModal/RulesModalContent';
import { CombatModalContent } from '../components/organisms/CyberModal/CombatModalContent';
import { LoreModalContent } from '../components/organisms/CyberModal/LoreModalContent';

export const modalDatabase: Record<string, ModalContentData> = {
  about: {
    title: 'CYBERPUNK RED',
    content: (
      <p>
        Welcome to the official Cyberpunk Red tabletop companion interface. Access core rules, netrunner databases, weapons caches, and Night City sector telemetry.
      </p>
    )
  },
  hero: {
    title: 'WELCOME TO NIGHT CITY',
    content: (
      <p>
        High tech. Low life. No future. Night City is a megalopolis obsessed with power, glamour, and body modification. As an Edgerunner, your reputation is your currency and your chrome is your survival tool.
      </p>
    )
  },
  factions: {
    title: 'NIGHT CITY FACTIONS',
    content: (
      <>
        <p>The power brokers of the dark future:</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>ARASAKA CORP</strong>
            Security mega-corporation, masters of stealth &amp; subversion.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>MILITECH</strong>
            American arms manufacturer &amp; aggressive military contractor.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>MAELSTROM</strong>
            Cyberpsychotic gang obsessed with extreme body augmentation.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>VALENTINOS</strong>
            Chicano brotherhood bound by honor, religion &amp; family loyalty.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>TYGER CLAWS</strong>
            Syndicate ruling Japantown with blades and cyber-bikes.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>VOODOO BOYS</strong>
            Elite Netrunner cult tearing through the Blackwall.
          </div>
        </div>
      </>
    )
  },
  inventory: {
    title: 'TACTICAL INVENTORY MANAGER',
    content: (
      <>
        <p>Active Loadout &amp; Systems:</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>NEUROPORT &amp; CHIPS</strong>
            Interface cables, Virtu recorder, encrypted memory shard.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>ARMOR / GEAR</strong>
            Light Armor Jacket (SP 11), Trauma Team Platinum card, Agent smartphone.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>CYBERDECK</strong>
            Raven Microcybernetics Kirama (7 slots, equipped with Killer, Sword, Armor ICE).
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>STIM PACKS</strong>
            2x Speedheal injectors, 1x Airhypo with Black Lace.
          </div>
        </div>
      </>
    )
  },
  weapons: {
    title: 'ARSENAL &amp; WEAPON CACHE',
    content: (
      <>
        <p>Available Firearms &amp; Melee Weapons:</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>MALORIAN ARMS 3516</strong>
            Heavy Pistol (4D6 Dmg, ROF 1, Mag 8) - Custom hand cannon with explosive kick.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>MILITECH CRUSHER</strong>
            Shotgun (5D6 Dmg, ROF 1, Mag 12) - Close-quarters point-defense powerhouse.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>TSUNAMI NUE</strong>
            Medium Pistol (2D6 Dmg, ROF 2, Mag 16) - Precision match-grade operative sidearm.
          </div>
          <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
            <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>MONO-KATANA</strong>
            Very Heavy Melee (4D6 Dmg, ROF 2) - Monofilament edged blade cutting armor clean.
          </div>
        </div>
      </>
    )
  },
  rules: {
    title: 'CORE RULES & MECHANICS // TTRPG GUIDE',
    content: <RulesModalContent />
  },
  lifepaths: {
    title: 'LIFEPATH GENERATOR // HISTORICAL ARCHIVE',
    content: <LifepathsModalContent />
  },
  classes: {
    title: 'CHARACTER ROLES / CLASSES // OPERATIVE DOSSIERS',
    content: <ClassesModalContent />
  },
  combat: {
    title: 'FRIDAY NIGHT FIREFIGHT // COMBAT RULES',
    content: <CombatModalContent />
  },
  lore: {
    title: 'CYBERPUNK LORE // HISTORICAL CHRONOLOGY',
    content: <LoreModalContent />
  },
  general: {
    title: 'GENERAL INFORMATION',
    content: (
      <p>
        Cyberpunk RED is the latest edition of Mike Pondsmith's classic tabletop roleplaying game of the Dark Future, set in the year 2045 during the Time of the Red.
      </p>
    )
  },
  creator: {
    title: 'CHARACTER CREATOR',
    content: (
      <p>
        Select your role (Solo, Netrunner, Tech, Medtech, Rockerboy, Fixer, Lawman, Exec, Media, Nomad). Distribute STAT points across INT, REF, DEX, TECH, COOL, WILL, LUCK, MOVE, BODY, and EMP.
      </p>
    )
  },
  map: {
    title: 'NIGHT CITY MAP',
    content: (
      <p>
        Access high-resolution district telemetry, gang territory overlays, security heatmaps, and travel times across Night City and the Combat Zones.
      </p>
    )
  },
  crew: {
    title: 'YOUR OPERATIVE ROSTER',
    content: (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
        <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
          <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>VEX // SOLO</strong>
          HP: 45 | REF: 8 | Weapons: Malorian 3516, Mono-Blade | Status: READY
        </div>
        <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
          <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>CIPHER // NETRUNNER</strong>
          Cyberdeck: Raven Micro 7-slot | Interface: +7 | Status: CONNECTED
        </div>
        <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
          <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>SPARK // TECH</strong>
          Specialty: Field Upgrades &amp; EMP Jamming | Status: ON-CALL
        </div>
        <div style={{ background: 'rgba(255, 0, 60, 0.05)', border: '1px solid rgba(216, 17, 36, 0.4)', padding: '10px', borderRadius: '3px' }}>
          <strong style={{ color: 'var(--red-bright)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-body)', fontSize: '15px' }}>DOC TORO // MEDTECH</strong>
          Specialty: Pharmaceuticals &amp; Field Surgery | Status: BASE CAMP
        </div>
      </div>
    )
  }
};
