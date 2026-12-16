import species from "../data/species.json";
import type { GameState, Pokemon } from "../server/types";

const SAVE_KEY = "living-adventure-save-v1";
const uid = () => crypto.randomUUID();
const list = species as any[];
function makePokemon(id:string, level=5):Pokemon {
  const s=list.find(x=>x.id===id) ?? list[0];
  const stat=(v:number)=>Math.floor(2*v*level/100)+level+10;
  return {uid:uid(),speciesId:s.id,name:s.name,level,xp:0,hp:stat(s.base.hp),maxHp:stat(s.base.hp),attack:Math.floor(2*s.base.attack*level/100)+5,defense:Math.floor(2*s.base.defense*level/100)+5,spAttack:Math.floor(2*s.base.spAttack*level/100)+5,spDefense:Math.floor(2*s.base.spDefense*level/100)+5,speed:Math.floor(2*s.base.speed*level/100)+5,types:s.type,moves:s.moves.slice(0,4),nature:"Hardy"};
}
let state:GameState|null=null;
const save=()=>{if(state)localStorage.setItem(SAVE_KEY,JSON.stringify(state));};
const log=(role:"player"|"narrator"|"system",text:string)=>{if(state){state.story.push({role,text,timestamp:Date.now()});if(state.story.length>120)state.story=state.story.slice(-120);save();}};
const wild=()=>{const options=["pikachu","bulbasaur","charmander","squirtle","sandshrew","shroomish","skrelp","magikarp","dratini"];const p=makePokemon(options[Math.floor(Math.random()*options.length)],3+Math.floor(Math.random()*5));return p;};
function damage(a:Pokemon,d:Pokemon,move:string){const power:Record<string,number>={"Tackle":40,"Quick Attack":40,"Swift":60,"Thunder Shock":40,"Vine Whip":45,"Razor Leaf":55,"Scratch":40,"Ember":40,"Water Gun":40,"Bubble":40,"Twister":40,"Dragon Breath":60,"Dig":80,"Absorb":20,"Mega Drain":40,"Acid":40,"Wrap":15};const n=Math.max(1,Math.floor((power[move]||35)*a.attack/Math.max(10,d.defense)/2+Math.random()*4));d.hp=Math.max(0,d.hp-n);return `${a.name} used ${move}! ${d.name} lost ${n} HP.`;}
export async function offlineApi(path:string,body:any={}) {
  if(path==="/status") { const raw=localStorage.getItem(SAVE_KEY);state=raw?JSON.parse(raw):null;return {configured:false,state}; }
  if(path==="/new"){const p=makePokemon(body.starter||"eevee");const opening:Record<string,string>={early:`Pallet Town is quiet at 6:30 AM. Professor Oak looks surprised to see ${body.name} so early. “Well now! You're certainly eager…”`,regular:`It's 8:00 AM in Pallet Town. Gary Oak is already at Professor Oak's Laboratory. Professor Oak has reserved a Pokémon for you. Ash has not arrived yet.`,late:`At 9:30 AM, you hurry into the laboratory. Gary has chosen his Pokémon, and Ash Ketchum has just arrived late.`};state={playerName:body.name||"Trainer",started:true,day:1,time:body.arrival==="early"?"6:30 AM":body.arrival==="late"?"9:30 AM":"8:00 AM",location:"Pallet Town",arrivalWindow:body.arrival||"regular",story:[{role:"narrator",text:`${opening[body.arrival||"regular"]} ${p.name} is now your partner. This is your journey; your choices shape it.`,timestamp:Date.now()}],party:[p],box:[],inventory:{"Poké Ball":5,Potion:3,Antidote:1},badges:[],flags:{},dexSeen:[p.speciesId],dexCaught:[p.speciesId],rivalName:"Mira"};save();return state;}
  if(path==="/load"){const raw=localStorage.getItem(SAVE_KEY);if(!raw)throw Error("No saved adventure found on this phone.");state=JSON.parse(raw);return state;}
  if(!state)throw Error("Start or load an adventure first.");
  if(path==="/save"){save();return {ok:true,state};}
  if(path==="/heal"){state.party.forEach(p=>p.hp=p.maxHp);log("system","Your entire team has been restored to full health.");return state;}
  if(path==="/action"){
    const action=String(body.action||"").trim();if(!action)return {state};log("player",action);const a=action.toLowerCase();
    if(/grass|route 1|look for pokemon|search the grass|explore outside/.test(a)){if(!state.pendingEncounter){state.pendingEncounter=wild();state.dexSeen=[...new Set([...state.dexSeen,state.pendingEncounter.speciesId])];log("narrator",`You step into the tall grass. A wild ${state.pendingEncounter.name} (Lv. ${state.pendingEncounter.level}) appears!`);}}
    else if(/heal|pokemon center|pokémon center/.test(a)){state.party.forEach(p=>p.hp=p.maxHp);log("narrator","The Pokémon Center's healing machine restores your team. The familiar chime rings through the room.");}
    else if(/oak|professor/.test(a))log("narrator","Professor Oak adjusts his glasses. “There's a whole world waiting beyond Pallet Town. Take your time, observe the Pokémon around you, and make your own decisions.”");
    else if(/ash|gary|rival/.test(a))log("narrator","You look around the laboratory and nearby streets. Trainers are beginning their journeys, each with plans of their own. Their stories will continue whether you join them or not.");
    else if(/talk|ask|speak/.test(a))log("narrator","The nearby resident pauses to speak with you. “If you're heading north, Route 1 is the path toward Viridian City. Watch the tall grass.”");
    else if(/map|north|route 1|viridian/.test(a)){state.location="Route 1";state.time="9:45 AM";log("narrator","You leave Pallet Town and follow the northern path onto Route 1. Tall grass sways beside the dirt trail. Viridian City lies farther north.");}
    else log("narrator",`You try to ${action}. The world responds to your choice, though this offline story system has limited interpretation. Try talking to Professor Oak, exploring Route 1, searching tall grass, or visiting the Pokémon Center.`);
    save();return {state};
  }
  if(path==="/encounter"){if(!state.pendingEncounter){state.pendingEncounter=wild();state.dexSeen=[...new Set([...state.dexSeen,state.pendingEncounter.speciesId])];log("narrator",`A wild ${state.pendingEncounter.name} appeared!`);}return state;}
  if(path==="/battle/move"){const enemy=state.pendingEncounter;if(!enemy)throw Error("No wild Pokémon is battling.");const player=state.party.find(p=>p.hp>0);if(!player)throw Error("All your Pokémon have fainted. Visit a Pokémon Center.");const move=String(body.move||player.moves[0]);log("narrator",damage(player,enemy,move));if(enemy.hp>0&&player.hp>0)log("narrator",damage(enemy,player,enemy.moves[0]));if(enemy.hp<=0){const xp=enemy.level*12;player.xp+=xp;if(player.xp>=player.level*player.level*10&&player.level<100){player.xp=0;player.level++;player.maxHp+=2;player.hp=Math.min(player.maxHp,player.hp+2);log("system",`${player.name} grew to level ${player.level}!`);}state.dexCaught=[...new Set([...state.dexCaught,enemy.speciesId])];state.pendingEncounter=undefined;log("system",`${enemy.name} fainted. ${player.name} gained ${xp} XP.`);}save();return {state};}
  if(path==="/catch"){const e=state.pendingEncounter;if(!e)throw Error("There is no wild Pokémon to catch.");if((state.inventory["Poké Ball"]||0)<=0)throw Error("You have no Poké Balls left.");state.inventory["Poké Ball"]--;if(Math.random()<.25+(1-e.hp/e.maxHp)*.65){if(state.party.length<6)state.party.push(e);else state.box.push(e);state.dexCaught=[...new Set([...state.dexCaught,e.speciesId])];state.pendingEncounter=undefined;log("system",`${e.name} was caught! It joined your ${state.party.length<=6?"party":"PC box"}.`);}else log("system",`${e.name} broke free!`);save();return {state};}
  throw Error("Unknown game action.");
}
