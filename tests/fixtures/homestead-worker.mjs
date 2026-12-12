// Test-only storage fixture. This module is never bundled or published with the production Worker.
import worker,{RabbitHome as OriginalHome} from './worker.mjs';
export class RabbitHome extends OriginalHome{
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(path==='/__fixture_seed'){this.world=await request.json();await this.ctx.storage.put('world',this.world);return new Response('seeded');}
    if(path==='/__fixture_backup')return Response.json(await this.ctx.storage.get('before-homestead-v2'));
    return super.fetch(request);
  }
}
export default worker;
