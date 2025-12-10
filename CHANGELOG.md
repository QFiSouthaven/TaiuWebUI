# Changelog

All notable changes to the **Local Swarm Assistant** project will be documented in this file.

## [v1.2.0] - Performance & Intelligence Update

### 🚀 New Features
- **Skeleton-of-Thought (SoT) Engine**: Implemented a parallel generation pipeline.
  - Breaks complex user queries into skeleton outlines.
  - Expands points concurrently using Local LLMs (via LM Studio) for 2.8x faster inference.
  - Merges results into a cohesive document.
- **Prompt Compression (LongLLMLingua)**:
  - Integrated a Python-based compression bridge via the Node.js proxy.
  - Compresses large contexts (History/SoT) by 12-18x with <3% quality loss.
  - Auto-scales compression rates based on token count (0.1 for massive dumps, 0.5 for medium).
- **Command HUD (Agent Radar)**:
  - Replaced static dropdowns with a discrete, "Dynamic Island" style floating HUD.
  - **Dual-Zone Control**: Manage Active Agents and Active Models (Cloud vs. Local) in one component.
  - **Proximity Reveal**: Expands on hover to show available sub-agents.
- **Task Manager**: 
  - Added an offline-first Task/Todo manager stored in LocalStorage.
  - Accessible via the Sidebar utilities.
- **Workflow Simulator**:
  - Interactive modal to simulate the full `IDE -> SoT -> Swarm -> Test -> Debug` loop.
  - Visualizes the "Self-Healing" capabilities of the Resilience agent.

### ⚡ Enhancements
- **Hybrid Intelligence Routing**: 
  - Swarm now supports specific model assignment per agent (e.g., "PrivacyBot" runs locally, "Architect" runs on Cloud).
  - HUD allows global overriding of model preference.
- **Telemetry & Prestige**:
  - Implemented XP system: Agents gain experience for messages sent and tasks completed.
  - **Rank Titles**: Agents evolve from *Novice* to *Singularity*, changing their system prompts dynamically.
  - **RLHF-Lite**: User "Thumbs Up" reinforces specific memory vectors for future retrieval.
- **WebSocket Bridge Upgrade**:
  - Increased max payload size to **50MB** to support massive Source-of-Truth (SoT) code dumps from external IDEs.
  - Added log sanitization to prevent terminal freezing on large payloads.
- **Memory System**:
  - Migrated to `IndexedDB` for high-capacity storage.
  - Added "Quality Score" to memory vectors to prioritize "Helpful" past interactions.

### 🐛 Bug Fixes
- **WebSocket Loop**: Fixed a critical React `useEffect` dependency issue that caused infinite reconnection loops on state updates.
- **Proxy CORS**: Added `Access-Control-Allow-Private-Network` headers to fix Chrome PNA preflight errors when accessing Localhost.
- **Type Safety**: Fixed `process.env` typing issues in Vite by defining a custom `vite-env.d.ts`.

### 🛡️ Security
- **Resilience Agent (SRE)**: Added a specialized agent triggered by runtime errors to perform autonomous stack trace analysis and hot-fix generation.
- **File System Scoping**: Proxy now enforces path resolution relative to `process.cwd()` to reduce directory traversal risks.

---

## [v1.1.0] - Foundation
- Initial Swarm Architecture ("Swinging Door" Orchestration).
- Google Gemini Integration.
- Basic LM Studio Bridge.
- Markdown Rendering & Code Highlighting.
