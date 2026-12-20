import type { EquipmentSlot } from '../types/rpg'

/**
 * 21 hand-crafted 24x24 pixel-art RPG equipment sprites matching HeroSprite & MonsterSprite.
 */
export function ItemSprite({
  itemId,
  size = 44,
  className = '',
}: {
  itemId: string
  size?: number
  className?: string
}) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    className: `pixel-crisp ${className}`,
    'aria-hidden': true as const,
  }

  switch (itemId) {
    // 1. Crimson Dev Headband
    case 'eq-head-band':
      return (
        <svg {...props}>
          {/* Trailing ribbons */}
          <rect x="16" y="13" width="3" height="2" fill="#b91c1c" />
          <rect x="18" y="15" width="3" height="2" fill="#dc2626" />
          <rect x="19" y="17" width="2" height="2" fill="#991b1b" />
          <rect x="15" y="15" width="2" height="3" fill="#991b1b" />
          {/* Main headband wrap */}
          <rect x="4" y="8" width="14" height="5" fill="#dc2626" />
          <rect x="3" y="9" width="16" height="3" fill="#ef4444" />
          <rect x="5" y="8" width="12" height="1" fill="#fca5a5" />
          <rect x="5" y="12" width="12" height="1" fill="#991b1b" />
          {/* Metal forehead plate */}
          <rect x="8" y="8" width="6" height="5" fill="#cbd5e1" />
          <rect x="9" y="9" width="4" height="3" fill="#f8fafc" />
          <rect x="10" y="10" width="2" height="1" fill="#475569" />
          {/* Knot */}
          <rect x="16" y="10" width="3" height="3" fill="#ef4444" />
          <rect x="17" y="11" width="1" height="1" fill="#fca5a5" />
        </svg>
      )

    // 2. Expo Wayfinder Hood
    case 'eq-head-hood':
      return (
        <svg {...props}>
          {/* Outer teal hood silhouette */}
          <rect x="8" y="4" width="8" height="2" fill="#14b8a6" />
          <rect x="6" y="6" width="12" height="3" fill="#0d9488" />
          <rect x="5" y="9" width="14" height="7" fill="#0f766e" />
          <rect x="4" y="15" width="16" height="4" fill="#115e59" />
          {/* Highlight ridge */}
          <rect x="9" y="5" width="6" height="1" fill="#5eead4" />
          <rect x="7" y="7" width="3" height="2" fill="#2dd4bf" />
          {/* Inner shadow opening */}
          <rect x="8" y="9" width="8" height="7" fill="#0d1326" />
          <rect x="9" y="10" width="6" height="5" fill="#172038" />
          {/* Glowing eyes hint */}
          <rect x="10" y="12" width="1" height="1" fill="#5eead4" />
          <rect x="13" y="12" width="1" height="1" fill="#5eead4" />
          {/* Gold ranger clasp */}
          <rect x="10" y="16" width="4" height="3" fill="#f59e0b" />
          <rect x="11" y="17" width="2" height="1" fill="#fef08a" />
        </svg>
      )

    // 3. Crown of 60 FPS (Legendary)
    case 'eq-head-crown':
      return (
        <svg {...props}>
          {/* Radiant golden glow */}
          <rect x="5" y="4" width="14" height="14" fill="#fde047" opacity="0.14" />
          {/* Crown spikes */}
          <rect x="4" y="8" width="2" height="7" fill="#eab308" />
          <rect x="4" y="7" width="2" height="2" fill="#fef08a" />
          <rect x="11" y="4" width="2" height="11" fill="#facc15" />
          <rect x="10" y="6" width="4" height="9" fill="#eab308" />
          <rect x="11" y="4" width="2" height="3" fill="#fef9c3" />
          <rect x="18" y="8" width="2" height="7" fill="#eab308" />
          <rect x="18" y="7" width="2" height="2" fill="#fef08a" />
          {/* Connecting arches */}
          <rect x="6" y="10" width="4" height="5" fill="#ca8a04" />
          <rect x="14" y="10" width="4" height="5" fill="#ca8a04" />
          {/* Base band */}
          <rect x="4" y="14" width="16" height="5" fill="#eab308" />
          <rect x="5" y="15" width="14" height="2" fill="#fde047" />
          <rect x="4" y="18" width="16" height="1" fill="#854d0e" />
          {/* Gems */}
          <rect x="11" y="10" width="2" height="3" fill="#38bdf8" />
          <rect x="11" y="10" width="1" height="1" fill="#e0f2fe" />
          <rect x="7" y="15" width="2" height="2" fill="#f43f5e" />
          <rect x="15" y="15" width="2" height="2" fill="#f43f5e" />
          <rect x="11" y="15" width="2" height="2" fill="#38bdf8" />
        </svg>
      )

    // 4. Wooden Stylus
    case 'eq-weapon-stylus':
      return (
        <svg {...props}>
          {/* Glowing nib at top-right */}
          <rect x="17" y="4" width="3" height="3" fill="#cbd5e1" />
          <rect x="18" y="4" width="2" height="2" fill="#f8fafc" />
          <rect x="19" y="3" width="2" height="2" fill="#38bdf8" />
          {/* Carved oak shaft */}
          <rect x="15" y="6" width="3" height="3" fill="#b45309" />
          <rect x="13" y="8" width="3" height="3" fill="#d97706" />
          <rect x="11" y="10" width="3" height="3" fill="#b45309" />
          <rect x="9" y="12" width="3" height="3" fill="#92400e" />
          <rect x="7" y="14" width="3" height="3" fill="#b45309" />
          {/* Leather grip wrap */}
          <rect x="5" y="16" width="3" height="3" fill="#78350f" />
          <rect x="4" y="17" width="3" height="3" fill="#451a03" />
          {/* Brass pommel */}
          <rect x="3" y="19" width="2" height="2" fill="#facc15" />
          {/* Wood highlights */}
          <rect x="14" y="7" width="1" height="1" fill="#fde68a" />
          <rect x="10" y="11" width="1" height="1" fill="#fde68a" />
        </svg>
      )

    // 5. Hermes Spellblade (Epic)
    case 'eq-weapon-hermes':
      return (
        <svg {...props}>
          {/* Arcane violet aura */}
          <rect x="12" y="3" width="9" height="9" fill="#c084fc" opacity="0.18" />
          {/* Crystal blade diagonal */}
          <rect x="17" y="3" width="4" height="3" fill="#f5d0fe" />
          <rect x="15" y="5" width="4" height="4" fill="#d8b4fe" />
          <rect x="13" y="7" width="4" height="4" fill="#a855f7" />
          <rect x="11" y="9" width="4" height="4" fill="#c084fc" />
          <rect x="9" y="11" width="4" height="4" fill="#9333ea" />
          {/* Bright edge gleam */}
          <rect x="18" y="3" width="2" height="1" fill="#ffffff" />
          <rect x="15" y="6" width="2" height="1" fill="#ffffff" />
          <rect x="12" y="9" width="2" height="1" fill="#f5d0fe" />
          {/* Winged golden crossguard */}
          <rect x="6" y="12" width="3" height="2" fill="#facc15" />
          <rect x="8" y="13" width="4" height="3" fill="#eab308" />
          <rect x="10" y="15" width="3" height="3" fill="#facc15" />
          <rect x="9" y="14" width="2" height="2" fill="#38bdf8" />
          {/* Hilt & pommel */}
          <rect x="6" y="16" width="3" height="3" fill="#581c87" />
          <rect x="4" y="18" width="3" height="3" fill="#facc15" />
          <rect x="5" y="19" width="1" height="1" fill="#fef08a" />
        </svg>
      )

    // 6. Meadow Apprentice Tunic
    case 'eq-armor-tunic':
      return (
        <svg {...props}>
          {/* Sleeves */}
          <rect x="3" y="7" width="4" height="6" fill="#16a34a" />
          <rect x="17" y="7" width="4" height="6" fill="#16a34a" />
          <rect x="4" y="7" width="3" height="2" fill="#4ade80" />
          <rect x="17" y="7" width="3" height="2" fill="#4ade80" />
          {/* Main tunic torso */}
          <rect x="7" y="6" width="10" height="14" fill="#22c55e" />
          <rect x="7" y="6" width="10" height="2" fill="#4ade80" />
          {/* Collar V-neck */}
          <rect x="10" y="5" width="4" height="3" fill="#14532d" />
          <rect x="11" y="7" width="2" height="2" fill="#fef3c7" />
          {/* Leather belt & brass buckle */}
          <rect x="7" y="14" width="10" height="2" fill="#78350f" />
          <rect x="10" y="13" width="4" height="4" fill="#facc15" />
          <rect x="11" y="14" width="2" height="2" fill="#92400e" />
          {/* Hem trim */}
          <rect x="7" y="19" width="10" height="1" fill="#14532d" />
        </svg>
      )

    // 7. Dual-OS Brigandine (Rare)
    case 'eq-armor-brigandine':
      return (
        <svg {...props}>
          {/* Steel shoulder pauldrons */}
          <rect x="3" y="6" width="5" height="5" fill="#0284c7" />
          <rect x="16" y="6" width="5" height="5" fill="#10b981" />
          <rect x="4" y="6" width="3" height="2" fill="#7dd3fc" />
          <rect x="17" y="6" width="3" height="2" fill="#6ee7b7" />
          {/* Split iOS-sky & Android-emerald breastplate */}
          <rect x="7" y="6" width="5" height="13" fill="#0ea5e9" />
          <rect x="12" y="6" width="5" height="13" fill="#10b981" />
          {/* Center gold seam */}
          <rect x="11" y="6" width="2" height="13" fill="#facc15" />
          {/* Plate rivets */}
          <rect x="8" y="8" width="1" height="1" fill="#e0f2fe" />
          <rect x="15" y="8" width="1" height="1" fill="#d1fae5" />
          <rect x="8" y="12" width="1" height="1" fill="#e0f2fe" />
          <rect x="15" y="12" width="1" height="1" fill="#d1fae5" />
          {/* Armored waist guard */}
          <rect x="7" y="15" width="10" height="2" fill="#1e293b" />
          <rect x="10" y="14" width="4" height="3" fill="#f59e0b" />
          <rect x="7" y="18" width="10" height="2" fill="#334155" />
        </svg>
      )

    // 8. Zero-Lag Mantle (Epic)
    case 'eq-cape-zerolag':
      return (
        <svg {...props}>
          {/* Flowing violet cloak body */}
          <rect x="7" y="5" width="10" height="3" fill="#6d28d9" />
          <rect x="6" y="8" width="12" height="5" fill="#7c3aed" />
          <rect x="5" y="13" width="14" height="6" fill="#5b21b6" />
          <rect x="4" y="18" width="16" height="3" fill="#4c1d95" />
          {/* Inner electric cyan sheen */}
          <rect x="9" y="8" width="6" height="10" fill="#8b5cf6" />
          <rect x="11" y="10" width="2" height="6" fill="#38bdf8" opacity="0.85" />
          {/* Gold trim hem */}
          <rect x="5" y="19" width="14" height="1" fill="#facc15" />
          {/* Golden collar clasp */}
          <rect x="8" y="5" width="8" height="2" fill="#f59e0b" />
          <rect x="11" y="5" width="2" height="3" fill="#fde047" />
        </svg>
      )

    // 9. Flexbox Compass
    case 'eq-acc-compass':
      return (
        <svg {...props}>
          {/* Top loop */}
          <rect x="10" y="3" width="4" height="2" fill="#facc15" />
          <rect x="11" y="4" width="2" height="1" fill="#0d101d" />
          {/* Brass housing */}
          <rect x="6" y="5" width="12" height="14" fill="#d97706" />
          <rect x="5" y="7" width="14" height="10" fill="#f59e0b" />
          <rect x="7" y="6" width="10" height="12" fill="#fef3c7" />
          {/* Compass dial face */}
          <rect x="8" y="7" width="8" height="10" fill="#1e293b" />
          {/* Cardinal ticks */}
          <rect x="11" y="7" width="2" height="1" fill="#facc15" />
          <rect x="11" y="16" width="2" height="1" fill="#94a3b8" />
          <rect x="8" y="11" width="1" height="2" fill="#94a3b8" />
          <rect x="15" y="11" width="1" height="2" fill="#94a3b8" />
          {/* Red/white needle */}
          <rect x="11" y="9" width="2" height="3" fill="#ef4444" />
          <rect x="11" y="12" width="2" height="3" fill="#e2e8f0" />
          <rect x="11" y="11" width="2" height="2" fill="#fde047" />
        </svg>
      )

    // 10. Effect Ward Amulet (Rare)
    case 'eq-acc-ward':
      return (
        <svg {...props}>
          {/* Silver/gold chain */}
          <rect x="8" y="4" width="8" height="1" fill="#fde68a" />
          <rect x="7" y="5" width="1" height="4" fill="#facc15" />
          <rect x="16" y="5" width="1" height="4" fill="#facc15" />
          <rect x="8" y="9" width="2" height="1" fill="#facc15" />
          <rect x="14" y="9" width="2" height="1" fill="#facc15" />
          {/* Pendant setting */}
          <rect x="9" y="10" width="6" height="9" fill="#eab308" />
          <rect x="8" y="12" width="8" height="6" fill="#ca8a04" />
          {/* Glowing amethyst crystal */}
          <rect x="10" y="11" width="4" height="7" fill="#a855f7" />
          <rect x="9" y="13" width="6" height="4" fill="#c084fc" />
          <rect x="10" y="12" width="2" height="2" fill="#f3e8ff" />
          <rect x="11" y="18" width="2" height="2" fill="#facc15" />
        </svg>
      )

    // 11. FlatList Grimoire (Rare Scroll)
    case 'eq-art-scroll':
      return (
        <svg {...props}>
          {/* Top wooden roller */}
          <rect x="4" y="5" width="16" height="3" fill="#92400e" />
          <rect x="3" y="6" width="2" height="1" fill="#facc15" />
          <rect x="19" y="6" width="2" height="1" fill="#facc15" />
          {/* Parchment sheet */}
          <rect x="6" y="8" width="12" height="10" fill="#fef3c7" />
          <rect x="6" y="8" width="12" height="1" fill="#fde68a" />
          {/* Inscribed list rows */}
          <rect x="8" y="10" width="2" height="1" fill="#10b981" />
          <rect x="11" y="10" width="5" height="1" fill="#78350f" />
          <rect x="8" y="12" width="2" height="1" fill="#10b981" />
          <rect x="11" y="12" width="5" height="1" fill="#78350f" />
          <rect x="8" y="14" width="2" height="1" fill="#38bdf8" />
          <rect x="11" y="14" width="4" height="1" fill="#78350f" />
          {/* Bottom wooden roller + emerald wax seal */}
          <rect x="4" y="17" width="16" height="3" fill="#92400e" />
          <rect x="3" y="18" width="2" height="1" fill="#facc15" />
          <rect x="19" y="18" width="2" height="1" fill="#facc15" />
          <rect x="10" y="16" width="4" height="4" fill="#10b981" />
          <rect x="11" y="17" width="2" height="2" fill="#6ee7b7" />
        </svg>
      )

    // 12. Codex of Virtualization (Legendary Tome)
    case 'eq-art-codex':
      return (
        <svg {...props}>
          {/* Arcane golden glow */}
          <rect x="4" y="3" width="16" height="18" fill="#38bdf8" opacity="0.16" />
          {/* Book cover */}
          <rect x="5" y="4" width="14" height="16" fill="#1d4ed8" />
          <rect x="5" y="4" width="3" height="16" fill="#1e3a8a" />
          {/* Gold spine clasps & corners */}
          <rect x="5" y="4" width="14" height="1" fill="#facc15" />
          <rect x="5" y="19" width="14" height="1" fill="#facc15" />
          <rect x="18" y="4" width="1" height="16" fill="#eab308" />
          <rect x="6" y="7" width="2" height="2" fill="#fde047" />
          <rect x="6" y="15" width="2" height="2" fill="#fde047" />
          {/* Glowing pages edge */}
          <rect x="19" y="5" width="1" height="14" fill="#fef9c3" />
          {/* Center sapphire rune */}
          <rect x="10" y="8" width="6" height="8" fill="#0ea5e9" />
          <rect x="11" y="9" width="4" height="6" fill="#7dd3fc" />
          <rect x="12" y="10" width="2" height="4" fill="#ffffff" />
          <rect x="10" y="11" width="6" height="2" fill="#fde047" />
        </svg>
      )

    // 13. Interface Circlet
    case 'eq-head-schema':
      return (
        <svg {...props}>
          {/* Silver band */}
          <rect x="4" y="11" width="16" height="3" fill="#94a3b8" />
          <rect x="4" y="11" width="16" height="1" fill="#e2e8f0" />
          <rect x="4" y="14" width="16" height="1" fill="#475569" />
          {/* Curly-brace wings */}
          <rect x="5" y="7" width="2" height="4" fill="#c4b5fd" />
          <rect x="4" y="9" width="1" height="1" fill="#c4b5fd" />
          <rect x="6" y="6" width="2" height="1" fill="#c4b5fd" />
          <rect x="17" y="7" width="2" height="4" fill="#c4b5fd" />
          <rect x="19" y="9" width="1" height="1" fill="#c4b5fd" />
          <rect x="16" y="6" width="2" height="1" fill="#c4b5fd" />
          {/* Center violet gem */}
          <rect x="10" y="7" width="4" height="5" fill="#7c3aed" />
          <rect x="9" y="8" width="6" height="3" fill="#8b5cf6" />
          <rect x="10" y="8" width="2" height="2" fill="#ede9fe" />
          <rect x="11" y="12" width="2" height="1" fill="#5b21b6" />
        </svg>
      )

    // 14. Forked Lens
    case 'eq-acc-union':
      return (
        <svg {...props}>
          {/* Brass rim */}
          <rect x="8" y="3" width="8" height="2" fill="#d97706" />
          <rect x="6" y="5" width="2" height="2" fill="#d97706" />
          <rect x="16" y="5" width="2" height="2" fill="#d97706" />
          <rect x="5" y="7" width="2" height="6" fill="#b45309" />
          <rect x="17" y="7" width="2" height="6" fill="#b45309" />
          <rect x="6" y="13" width="2" height="2" fill="#92400e" />
          <rect x="16" y="13" width="2" height="2" fill="#92400e" />
          <rect x="8" y="15" width="8" height="2" fill="#92400e" />
          {/* Glass */}
          <rect x="8" y="5" width="8" height="10" fill="#164e63" />
          <rect x="7" y="7" width="10" height="6" fill="#164e63" />
          <rect x="8" y="6" width="2" height="2" fill="#a5f3fc" />
          {/* Forked path inside the lens */}
          <rect x="11" y="11" width="2" height="4" fill="#facc15" />
          <rect x="9" y="9" width="2" height="2" fill="#facc15" />
          <rect x="13" y="9" width="2" height="2" fill="#67e8f9" />
          <rect x="8" y="8" width="1" height="1" fill="#facc15" />
          <rect x="15" y="8" width="1" height="1" fill="#67e8f9" />
          {/* Handle */}
          <rect x="11" y="17" width="2" height="5" fill="#78350f" />
          <rect x="11" y="21" width="2" height="1" fill="#f59e0b" />
        </svg>
      )

    // 15. Hydra Chainblade
    case 'eq-weapon-hydra':
      return (
        <svg {...props}>
          {/* Segmented blade links */}
          <rect x="17" y="3" width="4" height="3" fill="#c4b5fd" />
          <rect x="19" y="2" width="2" height="1" fill="#ede9fe" />
          <rect x="14" y="6" width="4" height="3" fill="#a78bfa" />
          <rect x="11" y="9" width="4" height="3" fill="#c4b5fd" />
          <rect x="8" y="12" width="4" height="3" fill="#a78bfa" />
          {/* Chain joints */}
          <rect x="17" y="6" width="1" height="1" fill="#4c1d95" />
          <rect x="14" y="9" width="1" height="1" fill="#4c1d95" />
          <rect x="11" y="12" width="1" height="1" fill="#4c1d95" />
          {/* Serpent guard */}
          <rect x="5" y="13" width="4" height="2" fill="#059669" />
          <rect x="8" y="16" width="2" height="3" fill="#059669" />
          <rect x="5" y="12" width="1" height="1" fill="#facc15" />
          <rect x="10" y="18" width="1" height="1" fill="#facc15" />
          {/* Grip */}
          <rect x="5" y="16" width="3" height="3" fill="#78350f" />
          <rect x="3" y="19" width="3" height="2" fill="#a16207" />
          <rect x="2" y="21" width="2" height="1" fill="#fde047" />
        </svg>
      )

    // 16. Weaver Mantle
    case 'eq-cape-echo':
      return (
        <svg {...props}>
          {/* Collar */}
          <rect x="7" y="3" width="10" height="3" fill="#be185d" />
          <rect x="10" y="4" width="4" height="2" fill="#facc15" />
          {/* Flowing mantle */}
          <rect x="6" y="6" width="12" height="6" fill="#9d174d" />
          <rect x="5" y="12" width="14" height="6" fill="#831843" />
          <rect x="4" y="18" width="16" height="3" fill="#701a3e" />
          <rect x="6" y="20" width="2" height="1" fill="#0d101d" />
          <rect x="11" y="20" width="2" height="1" fill="#0d101d" />
          <rect x="16" y="20" width="2" height="1" fill="#0d101d" />
          {/* Woven echo threads */}
          <rect x="8" y="8" width="8" height="1" fill="#f9a8d4" />
          <rect x="7" y="12" width="10" height="1" fill="#67e8f9" />
          <rect x="6" y="16" width="12" height="1" fill="#f9a8d4" />
          <rect x="11" y="8" width="2" height="10" fill="#fbcfe8" opacity="0.55" />
        </svg>
      )

    // 17. Polymorph Aegis
    case 'eq-armor-poly':
      return (
        <svg {...props}>
          {/* Shield rim */}
          <rect x="4" y="3" width="16" height="2" fill="#fde047" />
          <rect x="3" y="5" width="2" height="9" fill="#eab308" />
          <rect x="19" y="5" width="2" height="9" fill="#eab308" />
          <rect x="5" y="14" width="2" height="3" fill="#ca8a04" />
          <rect x="17" y="14" width="2" height="3" fill="#ca8a04" />
          <rect x="7" y="17" width="3" height="2" fill="#ca8a04" />
          <rect x="14" y="17" width="3" height="2" fill="#ca8a04" />
          <rect x="10" y="19" width="4" height="2" fill="#a16207" />
          {/* Shifting quarters */}
          <rect x="5" y="5" width="7" height="6" fill="#0ea5e9" />
          <rect x="12" y="5" width="7" height="6" fill="#a855f7" />
          <rect x="5" y="11" width="7" height="3" fill="#10b981" />
          <rect x="7" y="14" width="5" height="3" fill="#10b981" />
          <rect x="10" y="17" width="2" height="2" fill="#10b981" />
          <rect x="12" y="11" width="7" height="3" fill="#f43f5e" />
          <rect x="12" y="14" width="5" height="3" fill="#f43f5e" />
          <rect x="12" y="17" width="2" height="2" fill="#f43f5e" />
          {/* Core */}
          <rect x="10" y="9" width="4" height="4" fill="#fef9c3" />
          <rect x="11" y="10" width="2" height="2" fill="#ffffff" />
        </svg>
      )

    // 18. Automaton Pike
    case 'eq-weapon-iron':
      return (
        <svg {...props}>
          {/* Spearhead */}
          <rect x="18" y="2" width="3" height="2" fill="#f1f5f9" />
          <rect x="16" y="3" width="4" height="3" fill="#cbd5e1" />
          <rect x="15" y="5" width="3" height="2" fill="#94a3b8" />
          {/* Gear collar */}
          <rect x="12" y="6" width="5" height="5" fill="#f59e0b" />
          <rect x="11" y="8" width="7" height="1" fill="#f59e0b" />
          <rect x="14" y="5" width="1" height="7" fill="#f59e0b" />
          <rect x="13" y="7" width="3" height="3" fill="#78350f" />
          <rect x="14" y="8" width="1" height="1" fill="#fde047" />
          {/* Iron shaft */}
          <rect x="10" y="11" width="3" height="2" fill="#64748b" />
          <rect x="8" y="13" width="3" height="2" fill="#94a3b8" />
          <rect x="6" y="15" width="3" height="2" fill="#64748b" />
          <rect x="4" y="17" width="3" height="2" fill="#94a3b8" />
          <rect x="2" y="19" width="3" height="3" fill="#475569" />
          {/* Status light */}
          <rect x="8" y="14" width="1" height="1" fill="#34d399" />
        </svg>
      )

    // 19. Record Codex
    case 'eq-art-record':
      return (
        <svg {...props}>
          {/* Cover */}
          <rect x="4" y="3" width="16" height="18" fill="#7f1d1d" />
          <rect x="4" y="3" width="3" height="18" fill="#450a0a" />
          <rect x="4" y="3" width="16" height="1" fill="#facc15" />
          <rect x="4" y="20" width="16" height="1" fill="#facc15" />
          <rect x="19" y="4" width="1" height="16" fill="#fef3c7" />
          {/* Index tabs */}
          <rect x="20" y="6" width="2" height="2" fill="#38bdf8" />
          <rect x="20" y="10" width="2" height="2" fill="#34d399" />
          <rect x="20" y="14" width="2" height="2" fill="#f472b6" />
          {/* Golden key */}
          <rect x="9" y="7" width="5" height="5" fill="#facc15" />
          <rect x="10" y="8" width="3" height="3" fill="#7f1d1d" />
          <rect x="11" y="12" width="2" height="6" fill="#facc15" />
          <rect x="13" y="14" width="2" height="1" fill="#facc15" />
          <rect x="13" y="16" width="3" height="1" fill="#facc15" />
          <rect x="10" y="8" width="1" height="1" fill="#fef9c3" />
        </svg>
      )

    // 20. Guard Lantern
    case 'eq-acc-null':
      return (
        <svg {...props}>
          {/* Hanging ring */}
          <rect x="10" y="1" width="4" height="1" fill="#94a3b8" />
          <rect x="9" y="2" width="1" height="2" fill="#94a3b8" />
          <rect x="14" y="2" width="1" height="2" fill="#94a3b8" />
          {/* Cap */}
          <rect x="7" y="4" width="10" height="2" fill="#334155" />
          <rect x="8" y="4" width="8" height="1" fill="#64748b" />
          {/* Glass and frame */}
          <rect x="6" y="6" width="12" height="12" fill="#334155" />
          <rect x="8" y="7" width="8" height="10" fill="#fde68a" />
          <rect x="11" y="6" width="2" height="12" fill="#334155" />
          {/* Flame */}
          <rect x="9" y="11" width="2" height="4" fill="#f59e0b" />
          <rect x="13" y="11" width="2" height="4" fill="#f59e0b" />
          <rect x="9" y="9" width="1" height="2" fill="#ffffff" />
          <rect x="14" y="9" width="1" height="2" fill="#ffffff" />
          {/* Base */}
          <rect x="5" y="18" width="14" height="2" fill="#475569" />
          <rect x="7" y="20" width="10" height="2" fill="#1e293b" />
        </svg>
      )

    // 21. Crown of Inference
    case 'eq-head-grand':
      return (
        <svg {...props}>
          {/* Tall spires */}
          <rect x="3" y="6" width="2" height="8" fill="#facc15" />
          <rect x="7" y="8" width="2" height="6" fill="#eab308" />
          <rect x="11" y="3" width="2" height="11" fill="#fde047" />
          <rect x="15" y="8" width="2" height="6" fill="#eab308" />
          <rect x="19" y="6" width="2" height="8" fill="#facc15" />
          {/* Spire gems */}
          <rect x="3" y="5" width="2" height="1" fill="#38bdf8" />
          <rect x="11" y="2" width="2" height="1" fill="#f472b6" />
          <rect x="19" y="5" width="2" height="1" fill="#34d399" />
          {/* Band */}
          <rect x="3" y="13" width="18" height="5" fill="#ca8a04" />
          <rect x="3" y="13" width="18" height="1" fill="#fef08a" />
          <rect x="3" y="18" width="18" height="1" fill="#854d0e" />
          {/* Band jewels */}
          <rect x="6" y="15" width="2" height="2" fill="#38bdf8" />
          <rect x="10" y="14" width="4" height="3" fill="#a855f7" />
          <rect x="11" y="15" width="1" height="1" fill="#f3e8ff" />
          <rect x="16" y="15" width="2" height="2" fill="#34d399" />
        </svg>
      )

    default:
      return (
        <svg {...props}>
          <rect x="6" y="6" width="12" height="12" fill="#64748b" />
        </svg>
      )
  }
}

const pixels = (points: [number, number][], fill: string) =>
  points.map(([x, y]) => (
    <rect key={`${fill}-${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />
  ))

/** Crossed pixel swords: the combat power mark on the character sheet. */
export function PowerSprite({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" className="pixel-crisp" aria-hidden="true">
      {pixels(
        [
          [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7],
          [10, 1], [9, 2], [8, 3], [7, 4], [6, 5], [4, 6], [5, 5],
        ],
        '#e7ecff',
      )}
      {pixels([[8, 6], [6, 8], [3, 6], [5, 8], [4, 7], [7, 7]], '#ffcb60')}
      {pixels([[8, 8], [9, 9], [3, 8], [2, 9]], '#b8651b')}
      {pixels([[10, 10], [1, 10]], '#ffe79c')}
    </svg>
  )
}

/**
 * Subtle pixel silhouette displayed when an equipment slot is empty.
 */
export function EmptySlotSprite({
  slot,
  size = 34,
}: {
  slot: EquipmentSlot
  size?: number
}) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    className: 'pixel-crisp slot-ghost',
    'aria-hidden': true as const,
  }

  switch (slot) {
    case 'head':
      return (
        <svg {...props}>
          <rect x="5" y="9" width="2" height="6" fill="currentColor" />
          <rect x="11" y="6" width="2" height="9" fill="currentColor" />
          <rect x="17" y="9" width="2" height="6" fill="currentColor" />
          <rect x="5" y="14" width="14" height="3" fill="currentColor" />
        </svg>
      )
    case 'weapon':
      return (
        <svg {...props}>
          <rect x="15" y="5" width="4" height="4" fill="currentColor" />
          <rect x="12" y="8" width="4" height="4" fill="currentColor" />
          <rect x="9" y="11" width="4" height="4" fill="currentColor" />
          <rect x="7" y="13" width="6" height="2" fill="currentColor" />
          <rect x="5" y="16" width="3" height="3" fill="currentColor" />
        </svg>
      )
    case 'armor':
      return (
        <svg {...props}>
          <rect x="4" y="7" width="4" height="5" fill="currentColor" />
          <rect x="16" y="7" width="4" height="5" fill="currentColor" />
          <rect x="8" y="6" width="8" height="12" fill="currentColor" />
        </svg>
      )
    case 'cape':
      return (
        <svg {...props}>
          <rect x="8" y="5" width="8" height="3" fill="currentColor" />
          <rect x="6" y="8" width="12" height="6" fill="currentColor" />
          <rect x="5" y="14" width="14" height="5" fill="currentColor" />
        </svg>
      )
    case 'accessory':
      return (
        <svg {...props}>
          <rect x="8" y="6" width="8" height="2" fill="currentColor" />
          <rect x="6" y="8" width="2" height="8" fill="currentColor" />
          <rect x="16" y="8" width="2" height="8" fill="currentColor" />
          <rect x="8" y="16" width="8" height="2" fill="currentColor" />
          <rect x="11" y="10" width="2" height="4" fill="currentColor" />
        </svg>
      )
    case 'artifact':
      return (
        <svg {...props}>
          <rect x="6" y="5" width="12" height="14" fill="currentColor" />
          <rect x="9" y="8" width="6" height="2" fill="#0d101d" />
          <rect x="9" y="12" width="6" height="2" fill="#0d101d" />
        </svg>
      )
  }
}
