import type { BadgeDefinition, DomainId, EquippedGearMap, MonsterSpriteId } from '../types/rpg.ts'

export function HeroSprite({
  level,
  equippedGear,
  size = 64,
  className = '',
}: {
  level: number
  equippedGear?: EquippedGearMap
  size?: number
  className?: string
}) {
  const hasCrown = equippedGear
    ? equippedGear.head === 'eq-head-crown'
    : level >= 7
  const hasHood = equippedGear ? equippedGear.head === 'eq-head-hood' : false
  const hasHeadband = equippedGear ? equippedGear.head === 'eq-head-band' : !hasCrown
  const hasCape = equippedGear ? Boolean(equippedGear.cape) : level >= 3
  const hasSpellblade = equippedGear
    ? equippedGear.weapon === 'eq-weapon-hermes'
    : level >= 5
  const hasWeapon = equippedGear ? Boolean(equippedGear.weapon) : true
  const hasBrigandine = equippedGear ? equippedGear.armor === 'eq-armor-brigandine' : level >= 3
  const charm = equippedGear?.accessory
  const hasArtifactGlow = equippedGear ? Boolean(equippedGear.artifact) : level >= 6

  const tunicColor = hasCrown
    ? '#f59e0b'
    : hasBrigandine
      ? '#0ea5e9'
      : level >= 5
        ? '#7c3aed'
        : '#22c55e'
  const bladeColor = hasCrown
    ? '#fde047'
    : hasSpellblade
      ? '#c084fc'
      : '#d97706'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`pixel-crisp ${className}`}
      aria-hidden="true"
    >
      {/* Master or Grimoire Aura */}
      {(hasCrown || hasArtifactGlow) && (
        <circle
          cx="16"
          cy="16"
          r="14"
          fill={hasCrown ? '#fde047' : '#38bdf8'}
          opacity="0.22"
        />
      )}

      {/* Ground shadow */}
      <ellipse cx="15" cy="29" rx="8" ry="2" fill="#0f172a" opacity="0.3" />

      {/* Cape */}
      {hasCape && (
        <path
          d="M7 16 H11 V26 H6 Z"
          fill={hasCrown ? '#dc2626' : '#7c3aed'}
        />
      )}

      {/* Headgear: Crown / Wayfinder Hood / Crimson Headband */}
      {hasCrown ? (
        <g>
          <rect x="10" y="3" width="2" height="3" fill="#facc15" />
          <rect x="14" y="2" width="3" height="4" fill="#fde047" />
          <rect x="19" y="3" width="2" height="3" fill="#facc15" />
          <rect x="10" y="5" width="11" height="2" fill="#eab308" />
          <rect x="15" y="4" width="1" height="2" fill="#38bdf8" />
        </g>
      ) : hasHood ? (
        <g>
          <rect x="8" y="4" width="15" height="6" fill="#0d9488" />
          <rect x="10" y="3" width="11" height="2" fill="#14b8a6" />
        </g>
      ) : hasHeadband ? (
        <rect x="10" y="6" width="11" height="2" fill="#ef4444" />
      ) : null}

      {/* Hair */}
      <rect x="9" y="7" width="13" height="4" fill="#3b2314" />
      <rect x="9" y="9" width="2" height="4" fill="#3b2314" />
      <rect x="20" y="9" width="2" height="4" fill="#3b2314" />

      {/* Face */}
      <rect x="11" y="9" width="9" height="7" fill="#fed7aa" />
      <rect x="13" y="11" width="2" height="2" fill="#1e293b" />
      <rect x="17" y="11" width="2" height="2" fill="#1e293b" />
      <rect x="13" y="11" width="1" height="1" fill="#ffffff" />
      <rect x="17" y="11" width="1" height="1" fill="#ffffff" />
      <rect x="11" y="13" width="2" height="1" fill="#fb7185" opacity="0.6" />
      <rect x="18" y="13" width="2" height="1" fill="#fb7185" opacity="0.6" />

      {/* Body / Armor */}
      <rect x="10" y="16" width="11" height="8" fill={tunicColor} />
      <rect x="10" y="20" width="11" height="2" fill="#78350f" />
      <rect x="14" y="20" width="3" height="2" fill="#facc15" />

      {charm && (
        <g>
          <path d="M12 16h2v1h3v-1h2v1h-1v1h-5v-1h-1z" fill="#ffe495" />
          <rect x="14" y="17" width="3" height="3" fill="#503349" />
          <rect x="15" y="17" width="1" height="2" fill={charm === 'eq-acc-compass' ? '#ffda54' : '#d4b4ff'} />
        </g>
      )}

      {/* Arms */}
      <rect x="8" y="17" width="2" height="5" fill="#fed7aa" />
      <rect x="21" y="17" width="2" height="5" fill="#fed7aa" />

      {/* Boots */}
      <rect x="11" y="24" width="3" height="4" fill="#451a03" />
      <rect x="17" y="24" width="3" height="4" fill="#451a03" />

      {/* Weapon */}
      {hasWeapon && (
        <g>
          <rect x="23" y="15" width="4" height="2" fill="#f59e0b" />
          <rect x="24" y="8" width="2" height="7" fill={bladeColor} />
          <rect x="24" y="6" width="2" height="2" fill="#ffffff" opacity="0.85" />
          <rect x="24" y="17" width="2" height="3" fill="#78350f" />
        </g>
      )}
    </svg>
  )
}

export function MonsterSprite({
  sprite,
  size = 64,
  enraged = false,
  className = '',
}: {
  sprite: MonsterSpriteId
  size?: number
  enraged?: boolean
  className?: string
}) {
  switch (sprite) {
    case 'flex-slime':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="28" rx="10" ry="2.2" fill="#0f172a" opacity="0.3" />
          <rect x="8" y="12" width="16" height="14" rx="4" fill="#22c55e" />
          <rect x="6" y="16" width="20" height="10" rx="3" fill="#16a34a" />
          <rect x="10" y="10" width="12" height="4" fill="#4ade80" />
          {/* Gloss */}
          <rect x="10" y="13" width="3" height="3" fill="#bbf7d0" />
          {/* Cute MapleStory eyes */}
          <rect x="11" y="18" width="2" height="3" fill="#0f172a" />
          <rect x="19" y="18" width="2" height="3" fill="#0f172a" />
          <rect x="11" y="18" width="1" height="1" fill="#ffffff" />
          <rect x="19" y="18" width="1" height="1" fill="#ffffff" />
          <rect x="14" y="21" width="4" height="2" fill="#14532d" />
          {/* Little sprout on top */}
          <rect x="15" y="6" width="2" height="4" fill="#15803d" />
          <rect x="17" y="5" width="3" height="2" fill="#86efac" />
        </svg>
      )

    case 'padding-shroom':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="28" rx="9" ry="2.2" fill="#0f172a" opacity="0.3" />
          {/* Orange mushroom cap (classic MapleStory Orange Mushroom homage!) */}
          <rect x="6" y="8" width="20" height="10" rx="3" fill="#f97316" />
          <rect x="9" y="5" width="14" height="5" fill="#fb923c" />
          {/* Spots */}
          <rect x="9" y="10" width="3" height="3" fill="#ffedd5" />
          <rect x="19" y="9" width="3" height="3" fill="#ffedd5" />
          <rect x="15" y="6" width="2" height="2" fill="#ffedd5" />
          {/* Stem body */}
          <rect x="10" y="18" width="12" height="9" fill="#fef3c7" />
          <rect x="12" y="20" width="2" height="3" fill="#1e293b" />
          <rect x="18" y="20" width="2" height="3" fill="#1e293b" />
          <rect x="15" y="23" width="2" height="1" fill="#b45309" />
        </svg>
      )

    case 'effect-wraith':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="29" rx="7" ry="2" fill="#0f172a" opacity="0.25" />
          {/* Floating violet ghost */}
          <rect x="9" y="6" width="14" height="16" fill="#7c3aed" />
          <rect x="7" y="10" width="18" height="12" fill="#8b5cf6" />
          <rect x="7" y="22" width="4" height="4" fill="#6d28d9" />
          <rect x="14" y="22" width="4" height="5" fill="#6d28d9" />
          <rect x="21" y="22" width="4" height="4" fill="#6d28d9" />
          {/* Glowing eyes + infinity symbol forehead */}
          <rect x="11" y="13" width="3" height="3" fill="#fef08a" />
          <rect x="18" y="13" width="3" height="3" fill="#fef08a" />
          <rect x="13" y="8" width="6" height="2" fill="#38bdf8" />
          <rect x="13" y="18" width="6" height="2" fill="#3b0764" />
        </svg>
      )

    case 'keyless-stump':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="28" rx="10" ry="2.2" fill="#0f172a" opacity="0.3" />
          {/* Classic grumpy RPG tree stump */}
          <rect x="9" y="10" width="14" height="16" fill="#92400e" />
          <rect x="11" y="11" width="10" height="14" fill="#b45309" />
          <rect x="7" y="23" width="4" height="4" fill="#78350f" />
          <rect x="21" y="23" width="4" height="4" fill="#78350f" />
          {/* Top wood rings + leaf */}
          <rect x="10" y="8" width="12" height="3" fill="#fcd34d" />
          <rect x="21" y="5" width="4" height="4" fill="#22c55e" />
          <rect x="19" y="7" width="3" height="2" fill="#16a34a" />
          {/* Grumpy eyes */}
          <rect x="12" y="15" width="3" height="2" fill="#fef08a" />
          <rect x="18" y="15" width="3" height="2" fill="#fef08a" />
          <rect x="13" y="15" width="1" height="2" fill="#1e293b" />
          <rect x="19" y="15" width="1" height="2" fill="#1e293b" />
          <rect x="14" y="20" width="5" height="2" fill="#451a03" />
        </svg>
      )

    case 'route-drake':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="29" rx="9" ry="2" fill="#0f172a" opacity="0.3" />
          {/* Wings */}
          <rect x="3" y="10" width="6" height="8" fill="#0284c7" />
          <rect x="23" y="10" width="6" height="8" fill="#0284c7" />
          <rect x="5" y="8" width="4" height="4" fill="#38bdf8" />
          <rect x="23" y="8" width="4" height="4" fill="#38bdf8" />
          {/* Drake body */}
          <rect x="10" y="9" width="12" height="16" fill="#0ea5e9" />
          <rect x="12" y="16" width="8" height="8" fill="#bae6fd" />
          {/* Horns */}
          <rect x="10" y="5" width="2" height="4" fill="#facc15" />
          <rect x="20" y="5" width="2" height="4" fill="#facc15" />
          {/* Eyes */}
          <rect x="12" y="12" width="2" height="2" fill="#fef08a" />
          <rect x="18" y="12" width="2" height="2" fill="#fef08a" />
          <rect x="14" y="15" width="4" height="1" fill="#0c4a6e" />
        </svg>
      )

    case 'async-imp':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={`pixel-crisp ${className}`} aria-hidden="true">
          <ellipse cx="16" cy="29" rx="8" ry="2" fill="#0f172a" opacity="0.3" />
          {/* Mischievous electric crimson imp */}
          <rect x="9" y="8" width="14" height="14" fill="#e11d48" />
          <rect x="7" y="5" width="4" height="4" fill="#9f1239" />
          <rect x="21" y="5" width="4" height="4" fill="#9f1239" />
          {/* Lightning bolt */}
          <rect x="15" y="10" width="3" height="2" fill="#fde047" />
          <rect x="14" y="12" width="3" height="2" fill="#fde047" />
          {/* Eyes */}
          <rect x="11" y="14" width="3" height="2" fill="#fef08a" />
          <rect x="18" y="14" width="3" height="2" fill="#fef08a" />
          {/* Grin */}
          <rect x="12" y="18" width="8" height="2" fill="#ffffff" />
          <rect x="11" y="22" width="3" height="5" fill="#881337" />
          <rect x="18" y="22" width="3" height="5" fill="#881337" />
        </svg>
      )

    case 'lord-jank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" className={`pixel-crisp ${className}`} aria-hidden="true">
          {enraged && <circle cx="18" cy="18" r="16" fill="#ef4444" opacity="0.24" />}
          <ellipse cx="18" cy="33" rx="13" ry="2.5" fill="#0f172a" opacity="0.4" />
          {/* Massive stone shoulders */}
          <rect x="4" y="10" width="7" height="13" fill="#475569" />
          <rect x="25" y="10" width="7" height="13" fill="#475569" />
          <rect x="5" y="11" width="5" height="4" fill="#64748b" />
          <rect x="26" y="11" width="5" height="4" fill="#64748b" />
          {/* Torso */}
          <rect x="9" y="8" width="18" height="19" fill="#334155" />
          <rect x="11" y="10" width="14" height="14" fill="#475569" />
          {/* Crown / Jagged Horns */}
          <rect x="10" y="3" width="3" height="5" fill="#f59e0b" />
          <rect x="16" y="2" width="4" height="6" fill="#ef4444" />
          <rect x="23" y="3" width="3" height="5" fill="#f59e0b" />
          {/* Glowing Frame-Drop Core */}
          <rect x="15" y="18" width="6" height="5" fill={enraged ? '#ef4444' : '#f97316'} />
          <rect x="16" y="19" width="4" height="3" fill="#fef08a" />
          {/* Eyes */}
          <rect x="12" y="12" width="4" height="3" fill={enraged ? '#ef4444' : '#fb7185'} />
          <rect x="20" y="12" width="4" height="3" fill={enraged ? '#ef4444' : '#fb7185'} />
          <rect x="13" y="13" width="2" height="1" fill="#ffffff" />
          <rect x="21" y="13" width="2" height="1" fill="#ffffff" />
          {/* Heavy stone legs */}
          <rect x="10" y="27" width="6" height="5" fill="#1e293b" />
          <rect x="20" y="27" width="6" height="5" fill="#1e293b" />
        </svg>
      )
  }
}

export function BadgeIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: BadgeDefinition['icon']
  className?: string
}) {
  switch (icon) {
    case 'compass':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" fill="currentColor" />
        </svg>
      )
    case 'layers':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <polygon points="12 3 21 8 12 13 3 8 12 3" />
          <polyline points="3 13 12 18 21 13" />
          <polyline points="3 17 12 22 21 17" />
        </svg>
      )
    case 'zap':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      )
    case 'list':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <circle cx="4" cy="6" r="1.5" fill="currentColor" />
          <circle cx="4" cy="12" r="1.5" fill="currentColor" />
          <circle cx="4" cy="18" r="1.5" fill="currentColor" />
        </svg>
      )
    case 'map':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
          <line x1="9" y1="3" x2="9" y2="18" />
          <line x1="15" y1="6" x2="15" y2="21" />
        </svg>
      )
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2c2.8 3.2 6 6.2 6 10.5A6 6 0 1 1 6 12.5C6 9.9 7.4 7.7 9 6c0 2 1.2 3.1 2 3.1 0-2.7.2-5 1-7.1z" />
        </svg>
      )
    case 'crown':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zm0 2h18v2H3v-2z" />
        </svg>
      )
  }
}

export function DomainIcon({
  domain,
  className = 'w-4 h-4',
}: {
  domain: DomainId
  className?: string
}) {
  switch (domain) {
    case 'mobile':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <line x1="10" y1="18" x2="14" y2="18" />
        </svg>
      )
    case 'backend':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="6" rx="1.5" />
          <rect x="3" y="14" width="18" height="6" rx="1.5" />
          <circle cx="7" cy="7" r="1" fill="currentColor" />
          <circle cx="7" cy="17" r="1" fill="currentColor" />
        </svg>
      )
    case 'frontend':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <polyline points="8 11 6 13 8 15" />
          <polyline points="16 11 18 13 16 15" />
          <line x1="13" y1="10" x2="11" y2="16" />
        </svg>
      )
    case 'devops':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
        </svg>
      )
    case 'security':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      )
  }
}
