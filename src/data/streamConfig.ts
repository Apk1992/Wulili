// src/data/streamConfig.ts
export interface StreamConfigData {
  baseEarningPerSecond: number;
  energyCostPerSecond: number;
  moodCostPerSecond: number;
  autoStopEnergy: number;
  autoStopHealth: number;
  maxOfflineSeconds: number;
  minEnergyToStart: number;
  minHealthToStart: number;
  levelBaseHours: number; // 🔥 升级基础小时数
  levelBonusPerLevel: number; // 🔥 每级加成
  durationBonusTiers: DurationBonusTier[];
}

export interface DurationBonusTier {
  minHours: number;
  multiplier: number;
  label: string;
}

export const STREAM_CONFIG: StreamConfigData = {
  // 满状态下一小时赚 40 金币（挂机收益依然存在，但升级后只加一点）
  baseEarningPerSecond: 40 / 3600,
  // 满精力可支撑约 8 小时
  energyCostPerSecond: 12 / 3600,
  // 8 小时心情降约 48
  moodCostPerSecond: 6 / 3600,
  autoStopEnergy: 5,
  autoStopHealth: 10,
  maxOfflineSeconds: 8 * 60 * 60,
  minEnergyToStart: 10,
  minHealthToStart: 15,
  
  // 🔥 升级配置：初始 10 小时升 1 级
  levelBaseHours: 10,
  // 🔥 每级仅加 0.1% 收益
  levelBonusPerLevel: 0.001,

  durationBonusTiers: [
    { minHours: 0, multiplier: 1.0, label: '刚开始' },
    { minHours: 1, multiplier: 1.2, label: '渐入佳境' },
    { minHours: 2, multiplier: 1.5, label: '人气上升' },
    { minHours: 4, multiplier: 1.8, label: '热度爆棚' },
    { minHours: 8, multiplier: 2.0, label: '超长时直播' },
  ],
};

export interface StreamLevelInfo {
  level: number;
  progressToNext: number;
  bonusRate: number;
}

// 🔥 核心：无上限等级计算
export function computeStreamLevel(totalSeconds: number): StreamLevelInfo {
  if (totalSeconds <= 0) {
    return { level: 0, progressToNext: 0, bonusRate: 0 };
  }

  const totalHours = totalSeconds / 3600;
  
  // 等级 = 开根号(总小时 / 基础小时)，让前期升级快，后期极慢
  const levelRaw = Math.sqrt(totalHours / STREAM_CONFIG.levelBaseHours);
  const level = Math.floor(levelRaw);
  
  // 计算进度（用平方反推下一级的阈值）
  const nextLevelHours = Math.pow(level + 1, 2) * STREAM_CONFIG.levelBaseHours;
  const currentLevelHours = Math.pow(level, 2) * STREAM_CONFIG.levelBaseHours;
  const progressToNext = (totalHours - currentLevelHours) / (nextLevelHours - currentLevelHours);

  // 加成率：无上限，每级只加 0.1%
  const bonusRate = level * STREAM_CONFIG.levelBonusPerLevel;

  return {
    level,
    progressToNext: Math.min(1, Math.max(0, progressToNext)),
    bonusRate,
  };
}

export interface DurationBonusInfo {
  multiplier: number;
  label: string;
  nextTierAt: number | null;
  nextTierMultiplier: number | null;
}

export function computeDurationBonus(currentSessionSeconds: number): DurationBonusInfo {
  const hours = currentSessionSeconds / 3600;
  const tiers = STREAM_CONFIG.durationBonusTiers;

  let current = tiers[0];
  let next: DurationBonusTier | null = null;
  for (let i = 0; i < tiers.length; i += 1) {
    if (hours >= tiers[i].minHours) {
      current = tiers[i];
      next = i + 1 < tiers.length ? tiers[i + 1] : null;
    }
  }

  return {
    multiplier: current.multiplier,
    label: current.label,
    nextTierAt: next ? next.minHours : null,
    nextTierMultiplier: next ? next.multiplier : null,
  };
}
