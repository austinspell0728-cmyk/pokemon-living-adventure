import OpenAI from "openai";
import type { GameState } from "./types.js";
import { randomWildPokemon } from "./game.js";

const client = () => {
  if (!process.env.OPENAI_API_KEY) return null;
  return new OpenAI({apiKey:process.env.OPENAI_API_KEY});
};

export async function narrateAction(state:GameState, action:string) {
  const ai=client();
  if(!ai) {
    const lower=action.toLowerCase();
    if(lower.includes("grass")||lower.includes("investigate")||lower.includes("look around")||lower.includes("explore")) {
      const wild=randomWildPokemon();state.pendingEncounter=wild;state.dexSeen=[...new Set([...state.dexSeen,wild.speciesId])];
      return {text:`You move carefully through the grass. A wild ${wild.name} (Lv. ${wild.level}) appears! ${state.party[0]?.name} steps forward, ready to protect you.`,imagePrompt:`A wild ${wild.name} appears in a lush Pokémon-inspired forest route, cinematic story illustration.` ,event:"encounter"};
    }
    if(lower.includes("heal")||lower.includes("center")) {
      for(const p of state.party)p.hp=p.maxHp;
      return {text:"You visit the Pokémon Center. The team is fully restored, and the familiar healing chime rings through the room.",event:"healed"};
    }
    if(lower.includes("talk")||lower.includes("ask")) return {text:"The nearby trainer smiles. “There is a lot to discover along Route 1. Keep your eyes open, and remember that every Pokémon has its own temperament.”"};
    return {text:`You decide to ${action}. The village and surrounding countryside respond around you. The day continues, and there may be more to discover if you investigate nearby paths, speak with people, or explore the tall grass.`};
  }
  const response=await ai.responses.create({
    model:process.env.OPENAI_TEXT_MODEL||"gpt-6.3-astra",
    input:[
      {role:"system",content:`You are the Game Master for a private, single-player Pokémon text adventure set in Pallet Town during the original Indigo League era. Ash Ketchum and Gary Oak exist as independent characters; never make the player a sidekick or force them to follow Ash. Respect the chosen arrival window and established timeline. Be vivid, fair, concise (80-150 words), and responsive to free-form actions. Never decide battle damage, captures, inventory, XP, or stat changes; those are controlled by the game engine. Do not claim a Pokémon was caught unless the engine says so. Preserve continuity. Return JSON with keys: text (story response), image (boolean, true only for visually significant events), imagePrompt (short visual prompt or empty string), location (current location or unchanged), time (time string or unchanged), event (one of "none","encounter","discovery","evolution","milestone"). Only create a wild encounter when narratively justified. Do not create legendary Pokémon casually. Current game state: ${JSON.stringify({playerName:state.playerName,day:state.day,time:state.time,location:state.location,arrivalWindow:state.arrivalWindow,party:state.party.map(p=>({name:p.name,level:p.level,hp:p.hp,maxHp:p.maxHp})),inventory:state.inventory,flags:state.flags,seen:state.dexSeen})}`},
      {role:"user",content:action}
    ],
    text:{format:{type:"json_object"}}
  });
  const raw=response.output_text||"{}";
  let parsed:any={};try{parsed=JSON.parse(raw);}catch{}
  if(parsed.location)state.location=String(parsed.location).slice(0,100);
  if(parsed.time)state.time=String(parsed.time).slice(0,40);
  if(parsed.event==="encounter"&&!state.pendingEncounter){state.pendingEncounter=randomWildPokemon();state.dexSeen=[...new Set([...state.dexSeen,state.pendingEncounter.speciesId])];}
  return {text:String(parsed.text||"The adventure continues."),imagePrompt:parsed.image?String(parsed.imagePrompt||""): "",event:String(parsed.event||"none")};
}
export async function generateImage(prompt:string):Promise<string|null> {
  const ai=client(); if(!ai||!prompt)return null;
  try{
    // Use the Responses API image_generation tool. The older gpt-image-1
    // Images API model was retired in October 2026.
    const response=await ai.responses.create({
      model:process.env.OPENAI_TEXT_MODEL||"gpt-6.3-astra",
      input:`Create an original 16-bit era pixel-art scene for a private Pokémon-inspired text adventure. Use crisp pixel clusters, a limited retro handheld palette, and a coherent top-down RPG visual language. Do not reproduce an existing game screenshot, logo, sprite, or copyrighted promotional artwork. ${prompt}`,
      tools:[{type:"image_generation",model:process.env.OPENAI_IMAGE_MODEL||"gpt-image-2.5-flare"}]
    });
    const imageCall=response.output.find((item:any)=>item.type==="image_generation_call") as any;
    return imageCall?.result?`data:image/png;base64,${imageCall.result}`:null;
  }catch(error){console.error("Image generation failed:",error);return null;}
}
