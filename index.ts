import "dotenv/config";
import express from "express";
import cors from "cors";
import { newGame, addStory, attack, tryCatch, healParty, saveGame, loadGame, randomWildPokemon } from "./game.js";
import { narrateAction, generateImage } from "./ai.js";
import type { GameState } from "./types.js";

const app=express();app.use(cors());app.use(express.json({limit:"12mb"}));
let state:GameState|null=null;
const push=(role:"narrator"|"player"|"system",text:string,image?:string)=>{if(state)addStory(state,role,text,image);};
app.get("/api/status",(_req,res)=>res.json({configured:Boolean(process.env.OPENAI_API_KEY),model:process.env.OPENAI_TEXT_MODEL||"gpt-4.1-mini",state}));
app.post("/api/new",async(req,res)=>{
  const name=String(req.body.name||"Trainer").slice(0,24);
  const starter=String(req.body.starter||"eevee");
  const arrival=(["early","regular","late"].includes(req.body.arrival)?req.body.arrival:"regular") as "early"|"regular"|"late";
  if(!["eevee","pikachu","bulbasaur","charmander","squirtle"].includes(starter))return res.status(400).json({error:"Invalid starter."});
  state=newGame(name,starter,arrival);await saveGame(state);res.json(state);
});
app.post("/api/load",async(_req,res)=>{state=await loadGame();if(!state)return res.status(404).json({error:"No saved adventure found."});if(!state.arrivalWindow)state.arrivalWindow="regular";if(state.location==="Willowbrook Village")state.location="Pallet Town";res.json(state);});
app.post("/api/save",async(_req,res)=>{if(!state)return res.status(400).json({error:"No active game."});await saveGame(state);res.json({ok:true,state});});
app.post("/api/action",async(req,res)=>{
  if(!state)return res.status(400).json({error:"Start or load an adventure first."});
  const action=String(req.body.action||"").trim().slice(0,1000);if(!action)return res.status(400).json({error:"Enter an action."});
  push("player",action);
  try{
    const result=await narrateAction(state,action);
    push("narrator",result.text);
    let image:string|null=null;
    if(result.imagePrompt)image=await generateImage(result.imagePrompt);
    if(image){state.story[state.story.length-1].image=image;}
    await saveGame(state);res.json({state,image,event:result.event});
  }catch(e){console.error(e);res.status(500).json({error:"The Game Master encountered an error. Your previous save is safe."});}
});
app.post("/api/encounter",async(_req,res)=>{
  if(!state)return res.status(400).json({error:"No active game."});
  if(state.pendingEncounter)return res.json(state);
  const p=randomWildPokemon();state.pendingEncounter=p;state.dexSeen=[...new Set([...state.dexSeen,p.speciesId])];
  push("narrator",`A wild ${p.name} (Lv. ${p.level}) appeared!`);
  await saveGame(state);res.json(state);
});
app.post("/api/battle/move",async(req,res)=>{
  if(!state)return res.status(400).json({error:"No active game."});
  const enemy=state.pendingEncounter;if(!enemy)return res.status(400).json({error:"No wild Pokémon is battling."});
  const player=state.party.find(p=>p.hp>0);if(!player)return res.status(400).json({error:"All your Pokémon have fainted. Visit a Pokémon Center."});
  const move=String(req.body.move||player.moves[0]);if(!player.moves.includes(move))return res.status(400).json({error:"That Pokémon doesn't know this move."});
  const first=player.speed>=enemy.speed?player:enemy;
  const results:string[]=[];
  const hit=(a:any,d:any,m:string)=>{const r=attack(a,d,m);results.push(r.text);};
  if(first===player){hit(player,enemy,move);if(enemy.hp>0)hit(enemy,player,enemy.moves[0]);}
  else{hit(enemy,player,enemy.moves[0]);if(player.hp>0)hit(player,enemy,move);}
  if(enemy.hp<=0){
    const xp= Math.max(10,enemy.level*12);player.xp+=xp;
    const needed=player.level*player.level*10;
    if(player.xp>=needed&&player.level<100){player.xp-=needed;player.level++;player.maxHp+=2;player.hp=Math.min(player.maxHp,player.hp+2);results.push(`${player.name} grew to level ${player.level}!`);}
    state.pendingEncounter=undefined;state.dexCaught=[...new Set([...state.dexCaught,enemy.speciesId])];
    results.push(`${enemy.name} fainted. ${player.name} gained ${xp} XP.`);
  }
  push("narrator",results.join("\n"));
  await saveGame(state);res.json({state,results});
});
app.post("/api/catch",async(_req,res)=>{
  if(!state)return res.status(400).json({error:"No active game."});
  const result=tryCatch(state);push("system",result.message);await saveGame(state);res.json({state,result});
});
app.post("/api/heal",async(_req,res)=>{
  if(!state)return res.status(400).json({error:"No active game."});
  healParty(state);push("system","Your entire team has been restored to full health.");await saveGame(state);res.json(state);
});
app.get("/api/species",async(_req,res)=>{const data=await import("../data/species.json",{with:{type:"json"}});res.json(data.default);});
const port=Number(process.env.PORT||3001);app.listen(port,()=>console.log(`Game server listening on http://localhost:${port}`));
