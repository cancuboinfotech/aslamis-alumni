import { getPublicBootstrap } from '@/lib/data';
import GlimpsesView from '@/components/GlimpsesView';
import LoadError from '@/components/LoadError';

export const dynamic = 'force-dynamic';

export default async function GlimpsesPage() {
  try {
    const d = await getPublicBootstrap();
    return <GlimpsesView glimpses={d.glimpses} periods={d.glimpsePeriods} currentPeriod={d.settings.currentCommitteePeriod} />;
  } catch (e) {
    return <LoadError error={e} />;
  }
}
