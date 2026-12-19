import { getPublicBootstrap } from '@/lib/data';
import CommitteeView from '@/components/CommitteeView';
import LoadError from '@/components/LoadError';

export const dynamic = 'force-dynamic';

export default async function CommitteePage() {
  try {
    const d = await getPublicBootstrap();
    const periods = d.committeePeriods.length ? d.committeePeriods : [d.settings.currentCommitteePeriod];
    return <CommitteeView committees={d.committees} periods={periods} defaultPeriod={d.defaultCommitteePeriod} />;
  } catch (e) {
    return <LoadError error={e} />;
  }
}
