import type { DungeonBiome } from '../data/biomes'

export function BiomeBackdrop({ biome }: { biome: DungeonBiome }) {
  return (
    <picture className="biome-backdrop">
      <source media="(max-width: 630px)" srcSet={biome.art.compact} />
      <img src={biome.art.wide} alt="" />
    </picture>
  )
}
