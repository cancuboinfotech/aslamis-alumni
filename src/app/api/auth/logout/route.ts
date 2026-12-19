import { route } from '@/lib/http';
import { clearSession } from '@/lib/auth';

export const POST = route(async () => {
  await clearSession();
  return { success: true };
});
