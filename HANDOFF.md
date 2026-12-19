> Historical brief for the retired mobile development campaign. See README.md for the current TypeScript Dungeon game.

Mobile Dev RPG — Web MVP Handoff
1. The Goal
Build a small, playable web MVP of a MapleStory-inspired RPG learning game where the player's overarching quest is to become a Master of Mobile Development while playing an RPG game—starting with React Native & Expo.

Long-term, the game expands into a multi-track engineering RPG with additional realms/classes for Backend (BE), Frontend (FE), DevOps, and Security, taking on Boot.dev ($399/yr, backend-focused) with something cooler, more genuinely gamified, and more affordable (target ~$199–$249/yr later).

2. Embrace the Unknowns (MVP Mindset)
There are a lot of unknowns right now—final brand name, art direction, full curriculum, payments, and AI grading backend—and that is completely okay.

Do not stall waiting for every spec to be finalized.
Make sensible, fun defaults and ship a tight, playable vertical slice first.
Keep tracks, quests, and RPG progression data-driven (clean TypeScript/JSON modules) so new tracks (BE, FE, DevOps, Security), content, and mechanics plug in cleanly later.
3. Core MVP Gameplay Loop
Build one cohesive loop a user can play end-to-end in 5–10 minutes:

Character, Rank & RPG HUD
Player starts at the bottom rank (e.g., Apprentice Mobile Dev) on a visible progression ladder toward Master of Mobile Development.
HUD shows avatar, rank/title, level, XP bar, and earned badges/loot.
MapleStory-inspired charm and game feel—level-ups, XP popups, Boss HP bar, and crisp RPG UI—without building a full walking 2D MMO world.
Track Map (1 Playable Starter Track + Multi-Track Ready)
Playable v1 Track: React Native & Expo Foundations (5–8 connected quest nodes on a visual 2D map/skill path leading to a Boss).
Completing a node awards XP, unlocks the next node, and visually progresses the character along the map.
Optionally show locked "Coming Soon" track portals/tabs (Backend, Frontend, DevOps, Security) to signal the bigger RPG world without building their content yet.
Two Quest Types
Code-Reading / Trivia Quests (MorningDiff style): Show a realistic React Native / Expo code snippet (e.g., FlatList key bug, useEffect loop, flex layout quirk, Expo Router route). Learner picks the right answer, gets immediate feedback + concise explanation, and earns XP.
Interactive Coding Quests (Boot.dev style): Learner writes or fixes a short JS/TS/React Native function or component snippet directly in a web code editor and hits Run. Lightweight client-side test assertions validate the answer and deal damage / award XP.
Track Boss Encounter (Final Node)
A multi-step finale (e.g., combining harder fixes/questions against a Boss HP bar, plus a placeholder/preview hook for the future downloadable Expo boss repo + AI code review rank S / A / B / C).
Defeating the boss triggers a victory card (rank, XP, badge, title advancement toward Master) that feels shareable.
4. Visual Direction
Do NOT use MorningDiff's calm editorial newspaper look. This product should feel like a real, charming 2D RPG (pixel/retro-modern game UI, lively progression feedback, distinct zone/track feel).
Placeholder sprites, crisp SVG/pixel-style icons, or lightweight canvas/CSS animations are totally fine for v1—prioritize charm and responsiveness over custom art production.
5. Technical Guidance & Scope Guardrails
Stack: React + TypeScript + Vite (keeps it fast to deploy and consistent with our existing web tooling).
Architecture: Structure tracks as pluggable modules (tracks[] with id, domain, status: 'playable' | 'coming_soon', nodes[]) so BE, FE, DevOps, and Security can be added later without refactoring the core game loop.
Persistence: localStorage is enough for MVP (save XP, level, rank, completed quests, unlocked nodes). No auth or database required yet.
In-browser code execution: Keep coding quests focused on pure JS/TS logic, hooks/state helpers, or React Native data/style transforms that can be safely tested client-side in the browser without spinning up a backend sandbox.
Explicitly Out of Scope for v1
Real-time multiplayer, chat, or a walking 2D overworld
User accounts, Stripe billing, or backend APIs
Full in-browser iOS/Android emulator
Playable content for BE, FE, DevOps, or Security tracks (locked teasers only in v1)
Production AI code-review pipeline for downloadable GitHub/Expo repos (Phase 2)
6. Open Unknowns (Keep Flexible)
Brand name & visual identity: TBD (use a clean working title like CodeQuest or DevRealm as a placeholder so it fits Mobile now and BE/FE/DevOps/Security later).
Phase 2 Boss Projects: Downloadable Expo starter repos graded and ranked by an AI code reviewer.
Future Expansion: More Mobile tracks (Expo Router, Offline Sync, Native Modules, AI in Mobile Apps) plus full new realms for Backend (BE), Frontend (FE), DevOps, and Security.
Pricing & Funnel: Likely a free first zone feeding into a ~$199–$249/yr annual membership.
7. Definition of Done (v1 Vertical Slice)
User lands directly in the game (no login wall), sees their character HUD (on the path to Master of Mobile Development) and the React Native & Expo track map (with optional locked teasers for BE, FE, DevOps & Security).
User can play through at least 3 trivia/code-reading quests, 3 interactive code-writing quests, and 1 Boss fight.
XP, level-ups, node unlocks, and Boss defeat state work smoothly and persist across page refreshes.
