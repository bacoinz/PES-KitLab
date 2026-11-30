import { create } from 'zustand'

/** The competition badge shown on the sleeves of the preview (Logos tab), by team id; none = the one of the kit / of the team's league. Preview only. */
export const useBadgePreview = create<{ code: Record<number, string>; set: (teamId: number, code: string) => void }>((set) => ({
  code: {},
  set: (teamId, code) => set((s) => ({ code: { ...s.code, [teamId]: code } }))
}))
