import { Suspense } from 'react';

// My Components
import ClientCard from '@/app/ui/clientCard';
import ClientSearchBox from '@/app/ui/clientSearchBox';
import { requireAdmin } from '@/app/lib/adminAuth';
import { searchClients } from '@/app/lib/clients';

interface PageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

// Client search. Lists every client, narrowed as you type.
const AdminClientsPage = async ({ searchParams }: PageProps) => {
  await requireAdmin();
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.slice(0, 200) : '';
  const clients = await searchClients(query);

  return (
    <main id="admin-clients-page" className="flex flex-col p-4 gap-4">
      <div className="flex">
        <Suspense>
          <ClientSearchBox />
        </Suspense>
      </div>
      <p className="text-sm text-gray-600" aria-live="polite">
        {clients.length === 300 ? "Showing the first 300 clients" : `${clients.length} client${clients.length === 1 ? "" : "s"}`}
        {query ? ` matching "${query}"` : ""}
      </p>
      <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {clients.map((client) => <ClientCard key={client.id} client={client} />)}
      </ul>
    </main>
  );
}

export default AdminClientsPage;
