// src/store/useTravelStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_TRAVEL_DESTINATIONS,
  TRAVEL_BUFF_CONFIG,
  type TravelDestination,
} from '@/data/travelConfig';

const R2_BASE_URL = 'https://pub-daee64ddf4df4b6e8f58100ed89fd6d2.r2.dev';
const TRAVEL_JSON_URL = `${R2_BASE_URL}/data/travel.json`;
const CACHE_KEY = '@wulili/travel_destinations_cache';

interface TravelState {
  isTraveling: boolean;
  destinationId: string | null;
  startedAt: number | null;
  endAt: number | null;
  unlockedSpots: string[];
  happyBuffEndAt: number | null;
  lastTravelEndAt: number | null;
  /** 🔥 抽到的照片ID，供 UI 弹窗读取，使用后清空 */
  lastTravelResult: string | null;
}

interface TravelStore {
  state: TravelState;
  /** 🔥 动态目的地列表，默认用本地兜底 */
  destinations: TravelDestination[];
  destinationsLoaded: boolean;

  hydrateDestinations: () => Promise<void>;
  startTravel: (dest: TravelDestination) => void;
  finishTravel: () => { newSpotId: string | null };
  isSpotUnlocked: (spotId: string) => boolean;
  checkAndFinishTravel: () => boolean;
  clearLastTravelResult: () => void;
}

export const useTravelStore = create<TravelStore>()(
  persist(
    (set, get) => ({
      state: {
        isTraveling: false,
        destinationId: null,
        startedAt: null,
        endAt: null,
        unlockedSpots: [],
        happyBuffEndAt: null,
        lastTravelEndAt: null,
        lastTravelResult: null,
      },
      destinations: DEFAULT_TRAVEL_DESTINATIONS,
      destinationsLoaded: false,

      /**
       * 🔥 从 R2 拉取旅游数据
       * 优先级：R2 远程 > 本地缓存 > 代码默认值
       */
      hydrateDestinations: async () => {
        // 1. 先看看有没有上次成功的缓存
        try {
          const cached = await AsyncStorage.getItem(CACHE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed?.destinations) && parsed.destinations.length > 0) {
              set({ destinations: parsed.destinations, destinationsLoaded: true });
            }
          }
        } catch {}

        // 2. 尝试从 R2 拉最新数据
        try {
          const res = await fetch(`${TRAVEL_JSON_URL}?t=${Date.now()}`);
          if (res.ok) {
            const json = await res.json();
            const remoteList = json?.destinations;
            if (Array.isArray(remoteList) && remoteList.length > 0) {
              set({ destinations: remoteList, destinationsLoaded: true });
              await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ destinations: remoteList }));
              return;
            }
          }
        } catch (e) {
          console.warn('[travel] R2 拉取失败，使用本地兜底数据', e);
        }

        // 3. 没拉到 R2，用默认数据
        if (!get().destinationsLoaded) {
          set({ destinations: DEFAULT_TRAVEL_DESTINATIONS, destinationsLoaded: true });
        }
      },

      startTravel: (dest) => {
        const now = Date.now();
        set({
          state: {
            ...get().state,
            isTraveling: true,
            destinationId: dest.id,
            startedAt: now,
            endAt: now + dest.durationHours * 3600 * 1000,
            lastTravelResult: null,
          },
        });
      },

      finishTravel: () => {
        const { destinationId, unlockedSpots } = get().state;
        if (!destinationId) return { newSpotId: null };

        // 🔥 从 Store 的动态目的地列表里找，而不是写死的常量
        const dest = get().destinations.find((d) => d.id === destinationId);
        if (!dest) {
          // 如果找不到，说明这个地点被移除了。直接结束旅行给保底
          set({
            state: {
              ...get().state,
              isTraveling: false,
              destinationId: null,
              startedAt: null,
              endAt: null,
              lastTravelEndAt: Date.now(),
            },
          });
          return { newSpotId: null };
        }

        const uncollectedSpots = dest.spots.filter((s) => !unlockedSpots.includes(s.id));

        let newSpotId: string | null = null;
        if (uncollectedSpots.length > 0) {
          const randomIndex = Math.floor(Math.random() * uncollectedSpots.length);
          newSpotId = uncollectedSpots[randomIndex].id;
        }

        const now = Date.now();
        const buffConfig = TRAVEL_BUFF_CONFIG[dest.type] || { buffDays: 1 };

        set({
          state: {
            ...get().state,
            isTraveling: false,
            destinationId: null,
            startedAt: null,
            endAt: null,
            unlockedSpots: newSpotId
              ? Array.from(new Set([...unlockedSpots, newSpotId]))
              : unlockedSpots,
            happyBuffEndAt: now + buffConfig.buffDays * 24 * 3600 * 1000,
            lastTravelEndAt: now,
            lastTravelResult: newSpotId,
          },
        });

        return { newSpotId };
      },

      isSpotUnlocked: (spotId) => get().state.unlockedSpots.includes(spotId),

      checkAndFinishTravel: () => {
        const s = get().state;
        if (!s.isTraveling || !s.endAt) return false;

        if (Date.now() >= s.endAt) {
          get().finishTravel();
          return true;
        }
        return false;
      },

      clearLastTravelResult: () => {
        set((prev) => ({
          state: { ...prev.state, lastTravelResult: null },
        }));
      },
    }),
    {
      name: '@wulili/travel',
      storage: createJSONStorage(() => AsyncStorage),
      // 🔥 重要：不要把 destinations 也 persist 进去，避免与 R2 冲突
      partialize: (state) => ({ state: state.state }),
    }
  )
);
