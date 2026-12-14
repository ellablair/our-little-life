import { PEOPLE, migrateWorld, newWorld, publicWorld, applyCommand, movePlayers, repairPlayerPositions, leaveBench } from '../assets/rabbit-village/model.mjs';
import { swingHammer } from '../assets/rabbit-village/hammer.mjs';

import { villageAppVersion } from '../assets/rabbit-village/connection-version.mjs';
import { CLASSIC_BEDS, FIRST_EXPANSION, GARDEN_CROPS, prepareFlowerBeds } from '../assets/rabbit-village/village-spaces.mjs';

const flowerActions = new Set(['plant-flower', 'water-flower', 'harvest-flower']);
const refreshMessage = '家园有新玩法啦，请刷新页面。登录和共享进度都会保留。';

export class RabbitHome {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.hammerSwings = new Map();
    this.pushPressure = new Map();
    ctx.blockConcurrencyWhile(async () => {
      const saved=await ctx.storage.get('world');this.world=saved?migrateWorld(saved):newWorld();
      for (const ws of ctx.getWebSockets()) {
        const data = ws.deserializeAttachment();
        if (!data?.controller || !Object.hasOwn(PEOPLE,data.actor)) continue;
        for (const [actor,position] of [[data.actor,data.position],[data.displaced?.actor,data.displaced?.position]]) {
          if (Object.hasOwn(PEOPLE,actor)&&position?.movedAt>this.world.players[actor].movedAt) this.world.players[actor]=position;
        }
      }
      if(this.world.house.level&&Object.values(this.world.players).some(p=>p.zone==='flower-house'))prepareFlowerBeds(this.world);
      const relocated=repairPlayerPositions(this.world);
      if(saved&&saved.version!==this.world.version)await ctx.storage.put({'before-homestead-v2':saved,previous:saved,world:this.world});
      else if(saved&&!saved.fishBook)await ctx.storage.put({previous:saved,world:this.world});
      else if(saved && saved.flowerBeds?.length !== this.world.flowerBeds?.length)await ctx.storage.put({previous:saved,world:this.world});
      else if(relocated)await ctx.storage.put('world',this.world);
    });
    if (typeof WebSocketRequestResponsePair !== 'undefined') ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  send(ws, message) { try { ws.send(JSON.stringify(message)); } catch { /* The close event cleans up disconnected players. */ } }
  broadcast(message) { for (const ws of this.ctx.getWebSockets()) this.send(ws, message); }
  presence() { return Object.keys(PEOPLE).filter(id => this.ctx.getWebSockets().some(ws => { const a = ws.deserializeAttachment(); return a?.actor === id && a.controller && a.expires_at > Date.now(); })); }
  snapshot(actor = null) { return { type: 'world', world: publicWorld(this.world, actor), online: this.presence(), serverTime: Date.now() }; }
  needsUpdate(version) {
    // Refresh legacy clients after the world starts using rules they cannot represent.
    return (version < 2 && this.world.progress.started) || (version < 3 && this.world.progress.fishingStarted) || (version < 4 && this.world.progress.fishingCuisineStarted) || (version < 5 && this.world.progress.spacesStarted) || (version < 6 && this.world.progress.flowerBedsStarted) || (version < 7 && this.world.progress.bouquetDisplayStarted) || (version < 8 && this.world.progress.gardenStarted) || (version < 9 && this.world.progress.flowerMarketStarted);
  }
  broadcastWorld() {
    for (const ws of this.ctx.getWebSockets()) {
      const identity = ws.deserializeAttachment();
      if(this.needsUpdate(identity?.appVersion || 1)){
        this.send(ws,{type:'error',code:'update',message:refreshMessage});
        try{ws.close(4409,'Refresh for the village update');}catch{}
        continue;
      }
      this.send(ws, this.snapshot(identity?.expires_at > Date.now() ? identity.actor : null));
    }
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/world') return this.needsUpdate(villageAppVersion(url))?Response.json({error:refreshMessage},{status:409}):Response.json(this.snapshot(), { headers: { 'Cache-Control': 'no-store' } });
    if (url.pathname === '/ticket' && request.method === 'POST') {
      const actor = request.headers.get('X-Home-Actor'), expires_at = Number(request.headers.get('X-Home-Expires'));
      if (!Object.hasOwn(PEOPLE, actor) || expires_at <= Date.now()) return new Response('Unauthorized', { status: 401 });
      const ticket = crypto.randomUUID();
      await this.ctx.storage.put('ticket:' + ticket, { actor, expires_at, until: Date.now() + 30000 });
      // Expired one-use tickets must not accumulate indefinitely.
      const tickets = await this.ctx.storage.list({ prefix: 'ticket:' });
      const expired = [...tickets].filter(([, t]) => t.until < Date.now()).map(([key]) => key);
      if (expired.length) await this.ctx.storage.delete(expired);
      return Response.json({ ticket, user_id: actor, expires_at });
    }
    if (url.pathname !== '/socket' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Not found', { status: 404 });
    const protocols = (request.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(s => s.trim());
    if (!protocols.includes('rabbit-home.v1')) return new Response('Unsupported protocol', { status: 400 });
    const ticket = protocols.find(s => s.startsWith('ticket.'))?.slice(7);
    let identity = {};
    if (ticket) {
      if (!/^[a-f0-9-]{36}$/.test(ticket)) return new Response('Invalid ticket', { status: 401 });
      identity = await this.ctx.storage.transaction(async tx => { const key = 'ticket:' + ticket, data = await tx.get(key); if (data) await tx.delete(key); return data; });
      if (!identity || identity.until < Date.now() || identity.expires_at <= Date.now()) return new Response('Expired ticket', { status: 401 });
    }
    if (!identity.actor && this.ctx.getWebSockets().length >= 62) return new Response('The village is busy. Try again shortly.', { status: 429, headers: { 'Retry-After': '60' } });
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    const controller = identity.actor && !this.ctx.getWebSockets().some(ws => { const a = ws.deserializeAttachment(); return a.actor === identity.actor && a.controller && a.expires_at > Date.now(); });
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ actor: identity.actor || null, expires_at: identity.expires_at || 0, controller: Boolean(controller), lastMessage: 0, appVersion:villageAppVersion(url) });
    this.send(server, { type: 'identity', user_id: identity.actor || null, controller: Boolean(controller) });
    this.broadcastWorld();
    return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': 'rabbit-home.v1' } });
  }
  async webSocketMessage(ws, raw) {
    let command;
    const identity = ws.deserializeAttachment();
    try {
      if (typeof raw !== 'string' || raw.length > 4096) throw new Error('操作太大。');
      command = JSON.parse(raw);
      if (!identity.actor) throw new Error('请先登录，访客只能观看。');
      if (identity.expires_at <= Date.now()) throw Object.assign(new Error('登录已过期，请重新登录并核对共享进度。'), { code: 'expired' });
      if (command.action === 'takeover') {
        this.pushPressure.delete(identity.actor);
        for (const other of this.ctx.getWebSockets()) {
          const a=other.deserializeAttachment();
          if(a.actor!==identity.actor)continue;
          a.controller=other===ws;
          if(a.controller){
            const partner=Object.keys(PEOPLE).find(id=>id!==a.actor);
            a.position=this.world.players[a.actor];
            a.displaced={actor:partner,position:this.world.players[partner]};
          }
          other.serializeAttachment(a);
          this.send(other,{type:'identity',user_id:a.actor,controller:a.controller});
        }
        return;
      }
      if (!identity.controller) throw new Error('另一个窗口正在操作。可以选择接管。');
      if (command.action === 'hammer') {
        const event = swingHammer(this.world, identity.actor, this.presence(), Date.now(), this.hammerSwings);
        if (event) this.broadcast(event);
        return;
      }
      const version = identity.appVersion || 1;
      const flowerInteraction = flowerActions.has(command.action)
        || command.action === 'enter-space' && command.space === 'flower-house'
        || command.action === 'space-pick' && this.world.players[identity.actor].zone === 'flower-house';
      const gardenAction = (flowerActions.has(command.action) && (command.bed >= CLASSIC_BEDS || Object.hasOwn(GARDEN_CROPS, command.crop)))
        || (command.action === 'buy' && Object.hasOwn(GARDEN_CROPS, String(command.item).split(':')[1]))
        || (['make-bouquet','send-bouquet'].includes(command.action) && command.bouquet && command.bouquet !== 'bouquet');
      const marketAction = (flowerActions.has(command.action) && (command.bed >= FIRST_EXPANSION || command.crop === 'nemophila'))
        || (command.action === 'buy' && (command.item === 'seed:nemophila' || String(command.item).startsWith('flower:')));
      if (this.needsUpdate(version) || (version < 9 && marketAction) || (version < 8 && gardenAction) || (version < 5 && ['enter-space','space-pick','make-bouquet'].includes(command.action))
        || (version < 6 && flowerInteraction) || (version < 7 && command.action==='place-bouquet') || (version < 3 && command.action==='cast')) {
        throw Object.assign(new Error(refreshMessage), { code: 'update' });
      }
      if (command.action === 'move') {
        const now=Date.now();
        if(now-identity.lastMessage<70)return;
        const {players,push}=movePlayers(this.world,identity.actor,command,now,this.pushPressure);
        this.world.players=players;
        identity.position=players[identity.actor];identity.lastMessage=now;
        if(push)identity.displaced={actor:push.target,position:players[push.target]};
        ws.serializeAttachment(identity);
        this.broadcast({type:'positions',players,push,online:this.presence()});
        return;
      }
      const next = applyCommand(this.world, identity.actor, command);
      if (next !== this.world) {
        await this.ctx.storage.put({ previous: this.world, world: next });
        this.world = next;
        identity.position = next.players[identity.actor]; ws.serializeAttachment(identity);
        if(['enter','enter-space','exit','sit','stand'].includes(command.action))this.pushPressure.delete(identity.actor);
      }
      this.send(ws, { type: 'ack', id: command.id }); this.broadcastWorld();
    } catch (error) {
      this.send(ws, { type: 'error', id: command?.id, message: error.message, code: error.code, player: identity.actor ? this.world.players[identity.actor] : null });
    }
  }
  async webSocketClose(ws) {
    const data = ws.deserializeAttachment();
    if (data?.controller && this.world.players[data.actor]) {
      this.pushPressure.delete(data.actor);
      const p = this.world.players[data.actor];
      if (p.zone === 'lakeside') leaveBench(this.world,data.actor);
      p.fishing = null;
      await this.ctx.storage.put('world', this.world);
    }
    try { ws.close(1000, 'Goodbye'); } catch { /* Already closed. */ }
    this.broadcastWorld();
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
