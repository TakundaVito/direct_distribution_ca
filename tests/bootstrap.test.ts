import { it,expect,vi,afterEach } from 'vitest';
vi.mock('server-only',()=>({}));
import { POST } from '../src/app/api/admin/bootstrap/route';
afterEach(()=>vi.unstubAllEnvs());
it('keeps prototype setup closed without a valid, unexpired operator token',async()=>{
 const request=()=>new Request('https://example.com/api/admin/bootstrap',{method:'POST',headers:{authorization:'Bearer wrong'}});
 vi.stubEnv('ADMIN_BOOTSTRAP_TOKEN','');expect((await POST(request())).status).toBe(404);
 vi.stubEnv('ADMIN_BOOTSTRAP_TOKEN','a'.repeat(64));vi.stubEnv('ADMIN_BOOTSTRAP_EXPIRES','2000-01-01');expect((await POST(request())).status).toBe(404);
 vi.stubEnv('ADMIN_BOOTSTRAP_EXPIRES','2099-01-01');expect((await POST(request())).status).toBe(404);
});
