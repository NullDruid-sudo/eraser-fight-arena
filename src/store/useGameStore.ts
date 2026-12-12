import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  ArenaConfig,
  MatchStats,
  PlayerProfile,
  EraserSkin,
} from '@/types/game';
import { DEFAULT_PLAYER, DEFAULT_STATS, DEFAULT_SETTINGS, ERASER_SKINS } from '@/types/game';

export interface AppState {
  // Navigation
  phase: 'menu' | 'lobby' | 'playing' | 'results' | 'settings';
  setPhase: (phase: AppState['phase']) => void;

  // Player profile
  profile: PlayerProfile;
  setProfile: (profile: Partial<PlayerProfile>) => void;

  // Skins / progression
  unlockedSkins: string[];
  unlockSkin: (skinId: string) => void;
  isSkinUnlocked: (skinId: string) => boolean;
  selectedLevel: string | null;
  setSelectedLevel: (levelId: string | null) => void;
  unlockedLevels: string[];
  unlockLevel: (levelId: string) => void;
  isLevelUnlocked: (levelId: string) => boolean;

  // Stats
  stats: MatchStats;
  incrementMatches: () => void;
  incrementMatchWins: () => void;
  addRoundWins: (side: 'local' | 'remote', count?: number) => void;
  addFlicks: (count: number) => void;

  // Multiplayer session
  role: 'host' | 'client' | 'none';
  setRole: (role: AppState['role']) => void;
  connStatus: 'disconnected' | 'connecting' | 'connected' | 'failed';
  setConnStatus: (status: AppState['connStatus']) => void;
  myConnectionCode: string | null;
  setMyConnectionCode: (code: string | null) => void;
  pendingAnswerCode: string | null;
  setPendingAnswerCode: (code: string | null) => void;
  opponentName: string;
  setOpponentName: (name: string) => void;

  // In-game session
  turn: 'local' | 'remote';
  setTurn: (turn: AppState['turn']) => void;
  round: number;
  setRound: (round: number) => void;
  scores: { local: number; remote: number };
  setScores: (scores: { local: number; remote: number }) => void;
  matchWinner: 'local' | 'remote' | null;
  setMatchWinner: (winner: AppState['matchWinner']) => void;

  // Settings
  settings: typeof DEFAULT_SETTINGS;
  setSettings: (settings: Partial<typeof DEFAULT_SETTINGS>) => void;
  resetProgression: () => void;
}

const STORAGE_KEY = 'efa-v1';

export const useGameStore = create<AppState>()(
  persist(
    (set, get) => ({
      phase: 'menu',
      setPhase: (phase) => set({ phase }),

      profile: { ...DEFAULT_PLAYER },
      setProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),

      unlockedSkins: ['classic'],
      unlockSkin: (skinId) =>
        set((state) => ({
          unlockedSkins: state.unlockedSkins.includes(skinId)
            ? state.unlockedSkins
            : [...state.unlockedSkins, skinId],
        })),
      isSkinUnlocked: (skinId) =>
        get().unlockedSkins.includes(skinId),

      selectedLevel: null,
      setSelectedLevel: (levelId) => set({ selectedLevel: levelId }),

      unlockedLevels: ['classroom-desk'],
      unlockLevel: (levelId) =>
        set((state) => ({
          unlockedLevels: state.unlockedLevels.includes(levelId)
            ? state.unlockedLevels
            : [...state.unlockedLevels, levelId],
        })),
      isLevelUnlocked: (levelId) =>
        get().unlockedLevels.includes(levelId),

      stats: { ...DEFAULT_STATS },
      incrementMatches: () =>
        set((state) => ({ stats: { ...state.stats, matchesPlayed: state.stats.matchesPlayed + 1 } })),
      incrementMatchWins: () =>
        set((state) => ({ stats: { ...state.stats, matchWins: state.stats.matchWins + 1 } })),
      addRoundWins: (side, count = 1) =>
        set((state) => {
          if (side === 'local') {
            return {
              stats: {
                ...state.stats,
                roundWins: state.stats.roundWins + count,
              },
            };
          }
          return state;
        }),
      addFlicks: (count) =>
        set((state) => ({
          stats: { ...state.stats, totalFlicks: state.stats.totalFlicks + count },
        })),

      role: 'none',
      setRole: (role) => set({ role }),
      connStatus: 'disconnected',
      setConnStatus: (status) => set({ connStatus: status }),
      myConnectionCode: null,
      setMyConnectionCode: (code) => set({ myConnectionCode: code }),
      pendingAnswerCode: null,
      setPendingAnswerCode: (code) => set({ pendingAnswerCode: code }),
      opponentName: 'Opponent',
      setOpponentName: (name) => set({ opponentName: name }),

      turn: 'local',
      setTurn: (turn) => set({ turn }),
      round: 1,
      setRound: (round) => set({ round }),
      scores: { local: 0, remote: 0 },
      setScores: (scores) => set({ scores }),
      matchWinner: null,
      setMatchWinner: (winner) => set({ matchWinner: winner }),

      settings: { ...DEFAULT_SETTINGS },
      setSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),

      resetProgression: () =>
        set({
          unlockedSkins: ['classic'],
          unlockedLevels: ['classroom-desk'],
          stats: { ...DEFAULT_STATS },
          profile: { ...DEFAULT_PLAYER },
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        profile: state.profile,
        unlockedSkins: state.unlockedSkins,
        unlockedLevels: state.unlockedLevels,
        stats: state.stats,
        settings: state.settings,
      }),
    }
  )
);

// Helper skin lookup
export const skinById = (id: string): EraserSkin | undefined =>
  ERASER_SKINS.find((s) => s.id === id);

export const isSkinUnlockedByLevel = (skinId: string, unlockedLevels: string[]): boolean => {
  const skin = ERASER_SKINS.find((s) => s.id === skinId);
  if (!skin) return false;
  const level = DEFAULT_LEVELS.find((l) => l.id === skin.unlockAt.toString() || true);
  return true;
};

// Arena level IDs in progression order
export const LEVEL_IDS: string[] = [
  'classroom-desk',
  'notebook-cover',
  'wooden-desk',
  'polished-desk',
  'narrow-desk',
  'worn-desk',
  'laboratory-table',
  'library-desk',
  "principal's-desk",
  'championship-arena',
];

// Map unlockAt (1-based level number) -> level id
export const LEVEL_BY_INDEX: Record<number, string> = {
  1: 'classroom-desk',
  2: 'notebook-cover',
  3: 'wooden-desk',
  4: 'polished-desk',
  5: 'narrow-desk',
  6: 'worn-desk',
  7: 'laboratory-table',
  8: 'library-desk',
  9: "principal's-desk",
  10: 'championship-arena',
};

const DEFAULT_LEVELS: { id: string }[] = LEVEL_IDS.map((id) => ({ id }));
