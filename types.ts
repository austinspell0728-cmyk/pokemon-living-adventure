export type Move = { name: string; power: number; type: string; accuracy: number; category: "physical"|"special"|"status"; description: string };
export type Pokemon = {
  uid: string; speciesId: string; name: string; level: number; xp: number; hp: number; maxHp: number;
  attack: number; defense: number; spAttack: number; spDefense: number; speed: number;
  types: string[]; moves: string[]; status?: string; nature: string;
};
export type GameState = {
  playerName: string; started: boolean; day: number; time: string; location: string; arrivalWindow: "early"|"regular"|"late";
  story: { role: "narrator"|"player"|"system"; text: string; image?: string; timestamp: number }[];
  party: Pokemon[]; box: Pokemon[]; inventory: Record<string, number>;
  badges: string[]; flags: Record<string, boolean>; dexSeen: string[]; dexCaught: string[];
  rivalName: string; pendingEncounter?: Pokemon; activeBattle?: { enemy: Pokemon; turn: number };
};
