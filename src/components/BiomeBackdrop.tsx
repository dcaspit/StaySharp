import type { DungeonBiome } from '../data/biomes'

function Cobbles() {
  return (
    <g opacity="0.35">
      {Array.from({ length: 8 }, (_, row) =>
        Array.from({ length: 12 }, (_, col) => (
          <rect
            key={`${row}-${col}`}
            x={4 + col * 8 + (row % 2) * 3}
            y={38 + row * 7}
            width="6.2"
            height="5.2"
            rx="0.6"
            fill={row % 2 ? '#4a5168' : '#2f3548'}
          />
        )),
      )}
    </g>
  )
}

function StoneKeep() {
  return (
    <g>
      <rect width="100" height="100" fill="#1b2438" />
      <path d="M0 34 H100 V100 H0 Z" fill="#2a3144" />
      <Cobbles />
      <path d="M0 28 H100 V36 H0 Z" fill="#4b5368" />
      {[8, 22, 36, 50, 64, 78, 92].map((x) => (
        <rect key={x} x={x} y="20" width="6" height="10" fill="#5c657c" />
      ))}
      <rect x="70" y="8" width="22" height="28" fill="#3a4156" />
      <rect x="76" y="14" width="4" height="6" fill="#ffcb60" />
      <rect x="84" y="14" width="4" height="6" fill="#ffcb60" />
      <path d="M76 36 L81 28 L86 36 Z" fill="#2a3144" />
      <circle cx="22" cy="50" r="2.2" fill="#ff9a3c" />
      <circle cx="22" cy="50" r="5" fill="#ff9a3c" opacity="0.18" />
      <ellipse cx="58" cy="66" rx="5" ry="3" fill="#1a2030" stroke="#8b7355" />
      <path d="M88 58 H100 V78 H88 Z" fill="#6b542e" />
      <path d="M90 60 H100" stroke="#c9b48a" strokeWidth="1.2" />
      <path d="M90 66 H100" stroke="#c9b48a" strokeWidth="1.2" />
      <path d="M90 72 H100" stroke="#c9b48a" strokeWidth="1.2" />
    </g>
  )
}

function ScribeVaults() {
  return (
    <g>
      <rect width="100" height="100" fill="#2a2118" />
      <rect x="0" y="18" width="100" height="82" fill="#5a432c" />
      {[12, 32, 52, 72].map((x) => (
        <g key={x}>
          <rect x={x} y="22" width="16" height="28" fill="#3d2c1c" />
          <rect x={x + 2} y="25" width="12" height="2" fill="#d4a24a" />
          <rect x={x + 2} y="30" width="12" height="2" fill="#e2c48a" />
          <rect x={x + 2} y="35" width="12" height="2" fill="#c9a227" />
        </g>
      ))}
      <rect x="0" y="54" width="100" height="10" fill="#7a5a38" />
      <circle cx="28" cy="70" r="4" fill="#c9a227" />
      <rect x="25" y="70" width="6" height="10" fill="#8a6a32" />
      <circle cx="62" cy="72" r="4" fill="#c9a227" />
      <rect x="59" y="72" width="6" height="10" fill="#8a6a32" />
      <path d="M0 48 H10 V78 H0 Z" fill="#6b542e" />
      <path d="M90 30 Q100 50 90 70" fill="none" stroke="#7af0ff" strokeWidth="3" />
      <path d="M92 34 Q98 50 92 66" fill="none" stroke="#d7f1ff" strokeWidth="1.2" />
    </g>
  )
}

function ForkedCaverns() {
  return (
    <g>
      <rect width="100" height="100" fill="#1a1228" />
      <path d="M0 0 H100 V100 H0 Z" fill="#24183a" />
      <path d="M0 40 Q25 10 50 42 Q75 78 100 36 V100 H0 Z" fill="#2c2144" />
      <path d="M8 50 Q32 18 50 50" fill="none" stroke="#b388ff" strokeWidth="5" opacity="0.55" />
      <path d="M50 50 Q68 82 92 50" fill="none" stroke="#7ddea0" strokeWidth="5" opacity="0.55" />
      <polygon points="30,22 36,34 24,34" fill="#b388ff" />
      <polygon points="68,70 74,82 62,82" fill="#7ddea0" />
      <circle cx="50" cy="18" r="4" fill="#e9d5ff" opacity="0.8" />
      <rect x="90" y="34" width="10" height="32" fill="#3b2a22" />
      <rect x="92" y="38" width="6" height="24" fill="#1a1228" />
      <path d="M91 36 H100 V40 H91 Z" fill="#c9a227" />
      <circle cx="97" cy="50" r="2.4" fill="#ffcb60" />
    </g>
  )
}

function FoundryAqueducts() {
  return (
    <g>
      <rect width="100" height="100" fill="#1c1410" />
      <rect y="48" width="100" height="18" fill="#7a3b16" />
      <rect y="52" width="100" height="10" fill="#ff7a2f" opacity="0.85" />
      <rect y="20" width="100" height="8" fill="#8a4b22" />
      <rect y="78" width="100" height="8" fill="#8a4b22" />
      {[18, 38, 58, 78].map((x) => (
        <g key={x}>
          <rect x={x} y="28" width="6" height="50" fill="#c46a2b" />
          <rect x={x - 4} y="36" width="14" height="4" fill="#d4843a" />
        </g>
      ))}
      <path d="M0 40 H100" stroke="#ffb347" strokeWidth="1.4" />
      <rect x="0" y="38" width="10" height="28" fill="#3b2a22" />
      <circle cx="5" cy="52" r="2.2" fill="#ffcb60" />
      <path d="M90 18 H100 V34 H90 Z" fill="#5a4630" />
    </g>
  )
}

function MirrorSpire() {
  return (
    <g>
      <rect width="100" height="100" fill="#12182c" />
      <polygon points="50,4 78,96 22,96" fill="#1c2748" />
      <polygon points="50,12 70,90 30,90" fill="#243056" />
      {[78, 66, 54, 42, 30, 18].map((y, i) => (
        <rect key={y} x={28 + (i % 2) * 10} y={y} width="34" height="4" rx="1" fill="#9ad7ff" opacity="0.55" />
      ))}
      <ellipse cx="22" cy="28" rx="6" ry="9" fill="#7ec8ff" opacity="0.35" />
      <ellipse cx="78" cy="44" rx="6" ry="9" fill="#d7f1ff" opacity="0.28" />
      <path d="M0 70 H14 V86 H0 Z" fill="#3a4a72" />
      <path d="M86 12 H100 V28 H86 Z" fill="#8eb6ff" opacity="0.5" />
    </g>
  )
}

function PrismSanctum() {
  return (
    <g>
      <rect width="100" height="100" fill="#10182a" />
      <polygon points="50,8 92,38 76,88 24,88 8,38" fill="#1c3358" />
      <polygon points="50,18 80,40 68,78 32,78 20,40" fill="#24406c" />
      <polygon points="50,28 62,50 50,72 38,50" fill="#7af0ff" opacity="0.55" />
      <polygon points="50,28 62,50 50,50" fill="#ff7ad9" opacity="0.45" />
      <circle cx="22" cy="20" r="2" fill="#8ef0ff" />
      <circle cx="78" cy="22" r="2" fill="#ff7ad9" />
      <circle cx="84" cy="76" r="3" fill="#c084fc" />
      <path d="M0 44 H12 V60 H0 Z" fill="#8eb6ff" opacity="0.45" />
      <rect x="90" y="40" width="10" height="22" fill="#4b5568" />
    </g>
  )
}

function ClockworkCitadel() {
  return (
    <g>
      <rect width="100" height="100" fill="#1a1610" />
      <rect y="30" width="100" height="70" fill="#2c261c" />
      <circle cx="50" cy="50" r="22" fill="none" stroke="#e0b15a" strokeWidth="4" />
      <circle cx="50" cy="50" r="8" fill="#f0c36a" />
      {[0, 45, 90, 135].map((deg) => (
        <rect
          key={deg}
          x="48"
          y="26"
          width="4"
          height="12"
          fill="#e0b15a"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle cx="22" cy="28" r="10" fill="none" stroke="#b8860b" strokeWidth="3" />
      <circle cx="80" cy="24" r="8" fill="none" stroke="#f0c36a" strokeWidth="3" />
      <rect x="12" y="70" width="8" height="18" fill="#8a7040" />
      <rect x="10" y="66" width="12" height="6" fill="#e0b15a" />
      <rect x="0" y="42" width="10" height="20" fill="#4b5568" />
      <path d="M90 78 H100 V96 H90 Z" fill="#3d3424" />
    </g>
  )
}

function ObsidianLibrary() {
  return (
    <g>
      <rect width="100" height="100" fill="#0e1018" />
      {[10, 28, 46, 64, 82].map((x) => (
        <g key={x}>
          <rect x={x} y="12" width="10" height="76" fill="#1a1c28" stroke="#6d5bd0" />
          <rect x={x + 1.5} y="18" width="7" height="3" fill="#8b7cff" />
          <rect x={x + 1.5} y="28" width="7" height="3" fill="#c4b5fd" />
          <rect x={x + 1.5} y="38" width="7" height="3" fill="#8b7cff" />
        </g>
      ))}
      <rect x="40" y="44" width="20" height="14" fill="#221e38" stroke="#c4b5fd" />
      <rect x="0" y="70" width="10" height="20" fill="#2a2438" />
      <path d="M90 60 H100 V82 H90 Z" fill="#1d332c" />
    </g>
  )
}

function MistboundMire() {
  return (
    <g>
      <rect width="100" height="100" fill="#101816" />
      <ellipse cx="30" cy="80" rx="28" ry="16" fill="#163028" />
      <ellipse cx="74" cy="70" rx="26" ry="18" fill="#1a3830" />
      <path d="M8 74 Q30 82 48 64 Q60 40 86 28" fill="none" stroke="#7dba8a" strokeWidth="4" />
      <rect x="18" y="18" width="3" height="14" fill="#6b542e" />
      <circle cx="19.5" cy="16" r="3" fill="#f0d27a" />
      <polygon points="58,62 64,74 52,74" fill="#9ae6b4" opacity="0.7" />
      <path d="M78 78 Q82 60 86 78" stroke="#4d7c5a" fill="none" />
      <path d="M0 58 H10 V78 H0 Z" fill="#3d4a38" />
      <path d="M90 18 L100 8 V28 Z" fill="#c9b48a" />
    </g>
  )
}

function CrownOfTypes() {
  return (
    <g>
      <rect width="100" height="100" fill="#070814" />
      {Array.from({ length: 18 }, (_, i) => (
        <circle key={i} cx={(i * 17) % 100} cy={(i * 11) % 40} r="0.6" fill="#fff4c4" />
      ))}
      <polygon points="0,100 20,62 40,78 58,48 78,60 100,28 100,100" fill="#161428" />
      <polygon points="70,8 86,28 54,28" fill="#f5d76e" />
      <rect x="66" y="28" width="18" height="10" fill="#c9a227" />
      <rect x="72" y="22" width="6" height="8" fill="#ffe9a0" />
      <path d="M0 70 H12 V88 H0 Z" fill="#3a3420" />
      <rect x="46" y="54" width="4" height="16" fill="#8b7cff" />
    </g>
  )
}

const scenes = [
  StoneKeep,
  ScribeVaults,
  ForkedCaverns,
  FoundryAqueducts,
  MirrorSpire,
  PrismSanctum,
  ClockworkCitadel,
  ObsidianLibrary,
  MistboundMire,
  CrownOfTypes,
]

export function BiomeBackdrop({ biome }: { biome: DungeonBiome }) {
  const Scene = scenes[biome.dungeonIndex - 1] ?? StoneKeep
  return (
    <svg className="biome-backdrop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <Scene />
    </svg>
  )
}
