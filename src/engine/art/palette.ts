// 매장 색 조합과 계절별 창밖 색. 3D와 UI가 같은 값을 씁니다.
import type { Season } from '../types'

export interface Palette {
  id: string
  name: string
  floor: string
  floorLine: string
  wall: string
  trim: string
  wood: string
  woodDark: string
  top: string
  fabric: string
  accent: string
  metal: string
  leaf: string
  pot: string
  outside: string
}

export const PALETTES: Palette[] = [
  {
    id: 'cream',
    name: '따뜻한 크림',
    floor: '#ecd2ab',
    floorLine: '#dcbd90',
    wall: '#fdf3e2',
    trim: '#f0d7b8',
    wood: '#cf9f70',
    woodDark: '#a97b54',
    top: '#fbe9cf',
    fabric: '#f3b9a2',
    accent: '#ee8c6e',
    metal: '#c9d2dc',
    leaf: '#8fc49b',
    pot: '#e7a983',
    outside: '#dfead2',
  },
  {
    id: 'mint',
    name: '산뜻한 민트',
    floor: '#ead9bd',
    floorLine: '#dcc7a4',
    wall: '#e6f4ed',
    trim: '#bfe1d2',
    wood: '#d8b68d',
    woodDark: '#b08f69',
    top: '#fdf6e8',
    fabric: '#9ed4c1',
    accent: '#ff9c86',
    metal: '#cfd9df',
    leaf: '#7bbd95',
    pot: '#f5d9a8',
    outside: '#d8ecdf',
  },
  {
    id: 'lavender',
    name: '포근한 라벤더',
    floor: '#eadccd',
    floorLine: '#dccab8',
    wall: '#f1ebf9',
    trim: '#d5c8ef',
    wood: '#cfae90',
    woodDark: '#a98a6f',
    top: '#fbf3ea',
    fabric: '#c6b6ec',
    accent: '#f29fb4',
    metal: '#d3d6e4',
    leaf: '#9bc6a2',
    pot: '#f1c9b4',
    outside: '#e4e6f1',
  },
]

export const paletteById = (id: string): Palette => PALETTES.find((p) => p.id === id) ?? PALETTES[0]

export interface SeasonLook {
  sky: string
  skyLow: string
  tree: string
  ground: string
  light: string
  particle: string | null
}

export const SEASON_LOOK: Record<Season, SeasonLook> = {
  spring: { sky: '#cfeafa', skyLow: '#fdeff3', tree: '#f9bfd3', ground: '#cfe6b8', light: '#fff4e2', particle: '#fbc4d6' },
  summer: { sky: '#9fdcfb', skyLow: '#e6f8ff', tree: '#86cf96', ground: '#b9e0a0', light: '#fffbe8', particle: null },
  autumn: { sky: '#fbdcb6', skyLow: '#fff1dc', tree: '#f1a05a', ground: '#e6d49c', light: '#ffe9cc', particle: '#f0a35e' },
  winter: { sky: '#dbe6f2', skyLow: '#f7fafd', tree: '#f4f8fc', ground: '#f1f5f9', light: '#eef4ff', particle: '#ffffff' },
}
