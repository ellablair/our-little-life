import { PEOPLE } from './model.mjs?v=east-road-20261213';
import { MEMES } from './memes.mjs';
import { messageText } from './messages.mjs';

export class SpeechMessages {
  constructor(){this.clear();}
  clear(){this.viewer=null;this.seen=new Set();this.active=new Map();}
  observe(world,viewer,time){
    if(!Object.hasOwn(PEOPLE,viewer)){this.clear();return [];}
    const messages=[...(world?.messages||[]),...(world?.memes||[])].slice(-80).flatMap(message=>{
      if(!message||typeof message.id!=='string'||!Object.hasOwn(PEOPLE,message.actor)||!Number.isFinite(message.createdAt))return [];
      if(Object.hasOwn(MEMES,message.meme))return [{...message}];
      try{return [{...message,text:messageText(message.text)}];}catch{return [];}
    }).sort((a,b)=>a.createdAt-b.createdAt);
    if(this.viewer!==viewer){this.clear();this.viewer=viewer;for(const m of messages)this.seen.add(m.id);return [];}
    const fresh=[];
    for(const message of messages){
      if(this.seen.has(message.id))continue;this.seen.add(message.id);
      const duration=Math.min(12000,Math.max(6000,Array.from(message.text||'').length*75));
      if(message.createdAt>time+1000||message.createdAt+duration<=time)continue;
      const bubble={...message,until:message.createdAt+duration};this.active.set(message.actor,bubble);fresh.push(bubble);
    }
    while(this.seen.size>160)this.seen.delete(this.seen.values().next().value);
    return fresh;
  }
  sample(time){
    for(const[id,message]of this.active)if(message.until<=time)this.active.delete(id);
    return [...this.active.values()].sort((a,b)=>a.createdAt-b.createdAt);
  }
}
