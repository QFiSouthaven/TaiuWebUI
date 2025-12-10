
import { Agent } from '../types';

export type TelemetryEventType = 'MESSAGE_SENT' | 'SWARM_WIN' | 'USER_FEEDBACK' | 'TASK_COMPLETE';

interface RankConfig {
  minXp: number;
  title: string;
  capabilityDescription: string;
}

// Prestige Progression Curve
const RANKS: RankConfig[] = [
  { minXp: 0, title: 'Novice', capabilityDescription: 'Learning basic patterns. Responses are cautious.' },
  { minXp: 100, title: 'Apprentice', capabilityDescription: 'Gaining confidence. Context window utilization improved.' },
  { minXp: 500, title: 'Adept', capabilityDescription: 'Proficient in role. Reasoning capabilities expanded.' },
  { minXp: 1500, title: 'Expert', capabilityDescription: 'Highly capable. Analysis is deep and authoritative.' },
  { minXp: 3000, title: 'Master', capabilityDescription: 'Elite performance. Pattern recognition near perfection.' },
  { minXp: 6000, title: 'Grandmaster', capabilityDescription: 'Legendary status. Unlocks maximum creative temperature.' },
  { minXp: 10000, title: 'Singularity', capabilityDescription: 'Autonomous reasoning exceeds parameters.' }
];

const XP_REWARDS: Record<TelemetryEventType, number> = {
  MESSAGE_SENT: 10,       // Basic participation
  SWARM_WIN: 25,          // Selected by Orchestrator (winning the "Swinging Door")
  TASK_COMPLETE: 50,      // Successfully completing a tool call (future)
  USER_FEEDBACK: 100      // High reward for positive user reinforcement
};

const STORAGE_KEY = 'agent_telemetry_stats';

export const telemetryService = {
  // Load stats from local storage and merge with runtime agents
  loadStats: (): Record<string, { xp: number; level: number; rankTitle: string }> => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      console.error("Failed to load telemetry stats", e);
      return {};
    }
  },

  saveStats: (stats: Record<string, { xp: number; level: number; rankTitle: string }>) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  },

  calculateRank: (xp: number): RankConfig => {
    // Find the highest rank where xp >= minXp
    return RANKS.slice().reverse().find(r => xp >= r.minXp) || RANKS[0];
  },

  // Process an event and return the updated Agent object
  processEvent: (agent: Agent, eventType: TelemetryEventType): Agent => {
    const currentXp = agent.xp || 0;
    const reward = XP_REWARDS[eventType];
    const newXp = currentXp + reward;
    
    const rankConfig = telemetryService.calculateRank(newXp);
    
    // Simple level calculation: 1 level per 100 XP roughly, or just use rank index
    const level = Math.floor(newXp / 100) + 1;

    // Persist immediately
    const stats = telemetryService.loadStats();
    stats[agent.id] = {
      xp: newXp,
      level: level,
      rankTitle: rankConfig.title
    };
    telemetryService.saveStats(stats);

    return {
      ...agent,
      xp: newXp,
      level: level,
      rankTitle: rankConfig.title
    };
  },

  getRankDescription: (rankTitle: string): string => {
    const rank = RANKS.find(r => r.title === rankTitle);
    return rank ? rank.capabilityDescription : '';
  }
};
