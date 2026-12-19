export default function LoadError({ error }: { error: unknown }) {
  console.error(error);
  return (
    <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-2">
      <h2 className="text-lg font-bold text-red-900">Could not load portal data</h2>
      <p className="text-sm text-red-800">
        The database is unreachable or not configured yet. Check the Supabase environment variables and that the
        migration has been run.
      </p>
    </div>
  );
}
