// Roll a species on cast. Roll the special colour only after a successful reel.
export const RARE_CHANCE = 1 / 8;
export const RARE_BONUS_CHANCE = 1 / 4;
export const RARE_BONUS_USES = 6;
export const RARE_BONUS_LIMIT = 12;
export const rareChance = world => world.progress?.rareFishCatches>0 ? RARE_BONUS_CHANCE : RARE_CHANCE;
export const FISH = {
  minnow:    {name:'小银鱼', rareName:'月光银鱼',   rarity:'常见', weight:25, difficulty:1, sweep:1700, width:.26, sell:4},
  crucian:   {name:'鲫鱼',   rareName:'樱花鲫',     rarity:'常见', weight:18, difficulty:1, sweep:1600, width:.24, sell:6},
  carp:      {name:'鲤鱼',   rareName:'丹顶锦鲤',   rarity:'常见', weight:17, difficulty:2, sweep:1500, width:.22, sell:8},
  catfish:   {name:'鲶鱼',   rareName:'星夜鲶',     rarity:'少见', weight:12, difficulty:2, sweep:1430, width:.20, sell:10},
  perch:     {name:'太阳鱼', rareName:'琥珀太阳鱼', rarity:'少见', weight:10, difficulty:3, sweep:1300, width:.19, sell:12},
  trout:     {name:'虹鳟',   rareName:'极光虹鳟',   rarity:'珍稀', weight:8,  difficulty:3, sweep:1280, width:.18, sell:15},
  goldfish:  {name:'琉金',   rareName:'桃花琉金',   rarity:'珍稀', weight:5,  difficulty:4, sweep:1250, width:.17, sell:18},
  angelfish: {name:'神仙鱼', rareName:'蓝蝶神仙鱼', rarity:'罕见', weight:3,  difficulty:4, sweep:1200, width:.17, sell:23},
  arowana:   {name:'龙鱼',   rareName:'赤焰龙鱼',   rarity:'传说', weight:2,  difficulty:5, sweep:1180, width:.16, sell:30},
};

export function rollSpecies(random) {
  let roll = random() * 100;
  for (const [id, fish] of Object.entries(FISH)) {
    roll -= fish.weight;
    if (roll < 0) return id;
  }
  throw new Error('Invalid fishing weights');
}

// Old saves have a shared inventory and at most the last reel for each player.
// Record only what those fields prove. Never infer an owner or a date from a stack.
export function migrateFishing(world) {
  world.progress.rareFishCatches ??= 0;
  if(!Number.isSafeInteger(world.progress.rareFishCatches)||world.progress.rareFishCatches<0||world.progress.rareFishCatches>RARE_BONUS_LIMIT)throw new Error('Invalid fishing bonus save');
  if(world.progress.rareFishCatches>0||world.inventory['meal:starsoup']>0)world.progress.fishingCuisineStarted=true;
  if (world.fishBook == null) {
    world.fishBook = {};
    for (const id of Object.keys(FISH)) {
      if (world.inventory['fish:' + id]) world.fishBook[id] = { legacy:true };
    }
    for (const [actor, player] of Object.entries(world.players)) {
      const fish = player.lastReel?.fish;
      if (fish && Object.hasOwn(FISH, fish)) {
        const entry = world.fishBook[fish] ??= {};
        entry[actor] = {count:1, rare:0, firstAt:null};
      }
    }
  }
  world.aquarium ??= [];
  if (!Array.isArray(world.aquarium) || world.aquarium.some(id=>typeof id!=='string'||!Object.hasOwn(FISH,id))
      || new Set(world.aquarium).size!==world.aquarium.length) throw new Error('Invalid aquarium save');
}

export function recordCatch(world, actor, reel, now, random) {
  const id = reel.fish;
  const entry = world.fishBook[id] ??= {};
  const record = entry[actor] ??= {count:0, rare:0, firstAt:now};
  reel.rareChance = rareChance(world);
  reel.rare = random() < reel.rareChance;
  if(world.progress.rareFishCatches>0)world.progress.rareFishCatches--;
  record.count++;
  if (reel.rare) record.rare++;
  const key = (reel.rare ? 'rare:' : 'fish:') + id;
  world.inventory[key] = (world.inventory[key] || 0) + 1;
}
