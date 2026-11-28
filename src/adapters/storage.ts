// 저장소 연결부. 지금은 브라우저(localStorage)에만 저장하고,
// 나중에 서버 저장으로 바꿀 때는 StorageAdapter를 구현한 객체만 갈아 끼우면 됩니다.
import { migrateSave } from '../engine/sim/migrate'
import type { GameState, MonthReport } from '../engine/types'

export interface SaveData {
  g: GameState
  /** 결산 화면을 보던 중에 껐다 켜도 이어지도록 함께 저장합니다. */
  report: MonthReport | null
  savedAt: number
}

export interface StorageAdapter {
  load(): SaveData | null
  save(data: SaveData): void
  clear(): void
}

const KEY = 'first-time-boss/save/v1'

export const localSave: StorageAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return null
      const data = JSON.parse(raw) as SaveData
      if (data?.g?.version !== 1) return null
      migrateSave(data.g)
      return data
    } catch {
      return null
    }
  },
  save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      // 저장 공간이 막힌 환경(시크릿 창 등)에서는 조용히 넘어갑니다.
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // 위와 같음
    }
  },
}
