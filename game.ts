import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import species from "../data/species.json" with { type: "json" };
import type { GameState, Pokemon } from "./types.js";

const speciesList = species as any[];
const baseMoves: Record<string, {power:number;type:string;accuracy:number;category:"physical"|"special"|"status";description:string}> = {
  "Tackle": {power:40,type:"Normal",accuracy:100,category:"physical",description:"A straightforward physical attack."},
  "Quick Attack": {power:40,type:"Normal",accuracy:100,category:"physical",description:"A fast strike that usually acts first."},
  "Tail Whip": {power:0,type:"Normal",accuracy:100,category:"status",description:"Lowers the target's Defense."},
  "Swift": {power:60,type:"Normal",accuracy:100,category:"special",description:"A reliable attack that does not miss."},
  "Thunder Shock": {power:40,type:"Electric",accuracy:100,category:"special",description:"A small electric blast."},
  "Vine Whip": {power:45,type:"Grass",accuracy:100,category:"physical",description:"Strikes with slender vines."},
  "Growl": {power:0,type:"Normal",accuracy:100,category:"status",description:"Lowers the target's Attack."},
  "Razor Leaf": {power:55,type:"Grass",accuracy:95,category:"physical",description:"Sharp leaves slice the target."},
  "Scratch": {power:40,type:"Normal",accuracy:100,category:"physical",description:"Rakes the target with claws."},
  "Ember": {power:40,type:"Fire",accuracy:100,category:"special",description:"A small burst of flame."},
  "Water Gun": {power:40,type:"Water",accuracy:100,category:"special",description:"Shoots a stream of water."},
  "Bubble": {power:40,type:"Water",accuracy:100,category:"special",description:"Bubbles strike the target."},
  "Wrap": {power:15,type:"Normal",accuracy:90,category:"physical",description:"Wraps around the target."},
  "Twister": {power:40,type:"Dragon",accuracy:100,category:"special",description:"Whips up a small tornado."},
  "Thunder Wave": {power:0,type:"Electric",accuracy:90,category:"status",description:"May paralyze the target."},
  "Dragon Breath": {power:60,type:"Dragon",accuracy:100,category:"special",description:"A breath of draconic energy."},
  "Sand Attack": {power:0,type:"Ground",accuracy:100,category:"status",description:"Reduces the target's accuracy."},
  "Dig": {power:80,type:"Ground",accuracy:100,category:"physical",description:"Digs underground before striking."},
  "Absorb": {power:20,type:"Grass",accuracy:100,category:"special",description:"Drains a little HP from the target."},
  "Stun Spore": {power:0,type:"Grass",accuracy:75,category:"status",description:"May paralyze the target."},
  "Mega Drain": {power:40,type:"Grass",accuracy:100,category:"special",description:"Drains energy from the target."},
  "Acid": {power:40,type:"Poison",accuracy:100,category:"special",description:"Sprays a corrosive fluid."},
  "Splash": {power:0,type:"Normal",accuracy:100,category:"status",description:"Nothing happens."},
  "Electro Ball": {power:60,type:"Electric",accuracy:100,category:"special",description:"A ball of electrical energy."}
};
export function getSpecies(id: string) { return speciesList.find(s => s.id === id || s.name.toLowerCase() === id.toLowerCase()); }
export function createPokemon(speciesId: string, level = 5): Pokemon {
  const s = getSpecies(speciesId) ?? speciesList[0];
  const stat = (v:number) => Math.floor((2*v*level)/100)+level+10;
  return {uid:randomUUID(),speciesId:s.id,name:s.name,level,xp:0,hp:stat(s.base.hp),maxHp:stat(s.base.hp),
    attack:Math.floor((2*s.base.attack*level)/100)+5,defense:Math.floor((2*s.base.defense*level)/100)+5,
    spAttack:Math.floor((2*s.base.spAttack*level)/100)+5,spDefense:Math.floor((2*s.base.spDefense*level)/100)+5,
    speed:Math.floor((2*s.base.speed*level)/100)+5,types:s.type,moves:s.moves.slice(0,4),nature:"Hardy"};
}
export function newGame(playerName:string, starter:string, arrivalWindow:"early"|"regular"|"late"="regular"):GameState {
  const starterMon = createPokemon(starter,5);
  const openings = {
    early: {time:"6:30 AM", text:`Pallet Town is barely awake when ${playerName} reaches Professor Oak's Laboratory. The morning is quiet. Gary Oak has not arrived, and Ash is still at home. Professor Oak looks surprised to see a trainer this early. “Well now! You're certainly eager. There are a few things I wanted to show you before the others arrive…”`},
    regular: {time:"8:00 AM", text:`The day of the new trainers has arrived in Pallet Town. Gary Oak is already at Professor Oak's Laboratory, confident that the day belongs to him. The starter distribution is beginning, and Professor Oak has reserved a Pokémon for you. Ash Ketchum has not arrived yet.`},
    late: {time:"9:30 AM", text:`You hurry toward Professor Oak's Laboratory. The starter distribution has already begun. Gary has chosen his Pokémon, and Ash Ketchum has just arrived late, breathless and worried he has missed his chance. Professor Oak turns as you enter. “Ah! Another young trainer. You're cutting it close too!”`}
  };
  const opening=openings[arrivalWindow];
  return {playerName,started:true,day:1,time:opening.time,location:"Pallet Town",arrivalWindow,story:[
    {role:"narrator",text:`${opening.text} This is your journey, and the choices you make from this moment forward will shape it.`,timestamp:Date.now()}
  ],party:[starterMon],box:[],inventory:{"Poké Ball":5,"Potion":3,"Antidote":1},badges:[],flags:{},dexSeen:[starterMon.speciesId],dexCaught:[starterMon.speciesId],rivalName:"Mira"};
}
export function moveInfo(name:string) { return baseMoves[name] ?? {power:40,type:"Normal",accuracy:95,category:"physical" as const,description:"A basic attack."}; }
export function typeMultiplier(moveType:string, defenderTypes:string[]) {
  const chart:Record<string,string[]> = {Fire:["Grass","Ice","Bug","Steel"],Water:["Fire","Ground","Rock"],Grass:["Water","Ground","Rock"],Electric:["Water","Flying"],Ground:["Fire","Electric","Poison","Rock","Steel"],Ice:["Grass","Ground","Flying","Dragon"],Fighting:["Normal","Ice","Rock","Dark","Steel"],Poison:["Grass"],Psychic:["Fighting","Poison"],Dragon:["Dragon"]};
  const weak:Record<string,string[]> = {Fire:["Water","Ground","Rock"],Water:["Grass","Electric"],Grass:["Fire","Ice","Poison","Flying","Bug"],Electric:["Ground"],Ground:["Water","Grass","Ice"],Normal:["Fighting"],Dragon:["Ice","Dragon"]};
  let m=1; for(const t of defenderTypes){if(chart[moveType]?.includes(t))m*=2;if(weak[moveType]?.includes(t))m*=0.5;} return m;
}
export function attack(attacker:Pokemon, defender:Pokemon, moveName:string) {
  const move=moveInfo(moveName); if(move.category==="status") return {damage:0,text:`${attacker.name} used ${moveName}! ${move.description}`};
  if(Math.random()*100>move.accuracy) return {damage:0,text:`${attacker.name} used ${moveName}, but it missed!`};
  const atk=move.category==="special"?attacker.spAttack:attacker.attack;
  const def=move.category==="special"?defender.spDefense:defender.defense;
  const stab=attacker.types.includes(move.type)?1.5:1;
  const effectiveness=typeMultiplier(move.type,defender.types);
  const damage=Math.max(1,Math.floor((((2*attacker.level/5+2)*move.power*atk/Math.max(1,def))/50+2)*stab*effectiveness*(0.85+Math.random()*0.15)));
  defender.hp=Math.max(0,defender.hp-damage);
  const effect=effectiveness>1?" It's super effective!":effectiveness<1?" It's not very effective.":"";
  return {damage,text:`${attacker.name} used ${moveName} and dealt ${damage} damage!${effect}`};
}
export function healParty(state:GameState) { for(const p of state.party)p.hp=p.maxHp; return state; }
const SAVE_DIR=path.resolve("saves");
export async function saveGame(state:GameState,slot="slot1") { await fs.mkdir(SAVE_DIR,{recursive:true}); await fs.writeFile(path.join(SAVE_DIR,`${slot}.json`),JSON.stringify(state,null,2)); }
export async function loadGame(slot="slot1"):Promise<GameState|null> { try{return JSON.parse(await fs.readFile(path.join(SAVE_DIR,`${slot}.json`),"utf8"));}catch{return null;} }
export function addStory(state:GameState,role:"narrator"|"player"|"system",text:string,image?:string) {
  state.story.push({role,text,image,timestamp:Date.now()});
  if(state.story.length>100)state.story=state.story.slice(-100);
}
export function randomWildPokemon():Pokemon {
  const options=["pikachu","bulbasaur","charmander","squirtle","sandshrew","shroomish","skrelp","magikarp","dratini"];
  return createPokemon(options[Math.floor(Math.random()*options.length)],3+Math.floor(Math.random()*5));
}
export function tryCatch(state:GameState, ball="Poké Ball") {
  const target=state.pendingEncounter; if(!target)return {success:false,message:"There is no wild Pokémon to catch."};
  if((state.inventory[ball]??0)<=0)return {success:false,message:`You don't have any ${ball}s left.`};
  state.inventory[ball]--;
  const chance=Math.min(.95,.18+(1-target.hp/target.maxHp)*.62+(target.level<6?.15:0));
  if(Math.random()<chance){
    if(state.party.length<6)state.party.push(target);else state.box.push(target);
    state.dexCaught=[...new Set([...state.dexCaught,target.speciesId])];state.pendingEncounter=undefined;
    return {success:true,message:`Click... click... ${target.name} was caught! ${state.party.length<=6?"It joined your party.":"It was sent to your PC box."}`};
  }
  return {success:false,message:`Oh! ${target.name} broke free!`};
}
