import { getSettingsMap, readAlumniDirectory, readBatchCodes, toPublicSettings } from '@/lib/data';
import MembershipClient from '@/components/MembershipClient';
import LoadError from '@/components/LoadError';
import { Lock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function MembershipPage() {
  try {
    const [map, batchCodes, alumni] = await Promise.all([getSettingsMap(), readBatchCodes(), readAlumniDirectory()]);
    const settings = toPublicSettings(map);
    if (!settings.membershipEnabled) {
      return (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
            <Lock size={26} />
          </div>
          <h3 className="text-xl font-bold text-amber-900">Membership Registration Closed</h3>
          <p className="text-amber-800 text-sm max-w-xl mx-auto">
            Membership registration / renewal for the current period is currently closed. Please check back later or
            contact the committee.
          </p>
          <p className="ml-label !text-sm !text-amber-900 font-medium">
            നിലവിലെ കാലയളവിലേക്കുള്ള അംഗത്വ രജിസ്ട്രേഷനും പുതുക്കലും താൽക്കാലികമായി നിർത്തിവെച്ചിരിക്കുന്നു.
          </p>
        </div>
      );
    }
    return <MembershipClient period={settings.currentCommitteePeriod} batchCodes={batchCodes} alumni={alumni} />;
  } catch (e) {
    return <LoadError error={e} />;
  }
}
