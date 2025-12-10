
export interface Agent {
  id: string;
  name: string;
  role: string;
  systemInstruction: string;
  avatar: string;
  color: string;
  model: string;
  groups: string[];
  // Prestige System
  xp?: number;
  level?: number;
  rankTitle?: string;
}

export interface Message {
  id: string;
  agentId?: string; // If undefined, it's a user message
  content: string;
  timestamp: number;
  isThinking?: boolean;
  sources?: { title: string; uri: string }[];
  isLiked?: boolean; // User feedback flag
  isError?: boolean; // Flag for runtime errors
  isSystem?: boolean; // Flag for system notifications
}

export interface ChatSession {
  id: string;
  messages: Message[];
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}
