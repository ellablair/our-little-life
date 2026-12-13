import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, repairPlayerPositions, villageCollision, SHOP, SEED_BED, SITES } from '../assets/rabbit-village/model.mjs';
import { WORKBENCH } from '../assets/rabbit-village/homestead.mjs';
import { walkingPath } from '../assets/rabbit-village/pathfinding.mjs';
import { clearMovement } from '../assets/rabbit-village/collision.mjs';
import { destination } from '../assets/rabbit-village/gameplay.mjs';

const E='362587048';
test('all house sites keep the main road and lake approach open after moving facilities east', () => {
  for (let site=0;site<SITES.length;site++) {
    const world=newWorld();world.house={level:1,site,furniture:[]};
    Object.assign(world.progress.upgrades,{greenhouse:1,tools:2,irrigation:1});
    const yard=villageCollision(world,'outside');
    // Samples follow the painted trunk and the southern branch toward the lake.
    for(const p of [{x:12.1,y:10.2},{x:12.1,y:12.2},{x:12.1,y:14.2},{x:12.1,y:16.3},{x:15,y:16.8},{x:18,y:17.2},{x:20,y:18.4}]) {
      assert.equal(yard.blocked(p.x,p.y),false,JSON.stringify({site,p}));
    }
    for(const target of [WORKBENCH,SHOP]) {
      const start={x:12.1,y:16.3},path=walkingPath(yard,start,target,1.5);
      assert.ok(path,JSON.stringify({site,target}));
      for(const [i,p]of path.entries())assert.equal(clearMovement(yard,i?path[i-1]:start,p),true);
      assert.ok(Math.hypot(path.at(-1).x-target.x,path.at(-1).y-target.y)<=1.5);
    }
    assert.deepEqual(destination(world,E,'shop').x,SHOP.x);
    assert.deepEqual(destination(world,E,'workbench').y,WORKBENCH.y);
  }
});

test('old saved players inside a moved facility are repaired without changing progress or possessions', () => {
  const world=newWorld();world.progress.upgrades.greenhouse=1;
  const ids=Object.keys(world.players);
  Object.assign(world.players[ids[0]],WORKBENCH);
  Object.assign(world.players[ids[1]],SEED_BED);
  const before=structuredClone({inventory:world.inventory,progress:world.progress,plots:world.plots,house:world.house});
  assert.equal(repairPlayerPositions(world),true);
  for(const [id,p]of Object.entries(world.players))assert.equal(villageCollision(world,'outside',id).blocked(p.x,p.y),false);
  assert.deepEqual({inventory:world.inventory,progress:world.progress,plots:world.plots,house:world.house},before);
});
