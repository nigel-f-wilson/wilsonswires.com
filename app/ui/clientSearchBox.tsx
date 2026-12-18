'use client';

// Hooks
import React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';

// ICONS
import { MagnifyingGlassIcon } from '@heroicons/react/20/solid';

// Updates ?q= in the address bar as you type, which re-runs the search on the server.
const ClientSearchBox: React.FC = ({}) => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const search = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    if (term.trim()) params.set('q', term);
    else params.delete('q');
    replace(`${pathname}?${params.toString()}`);
  }, 300);

  return (
    <form role="search" action={pathname} className="relative flex flex-1" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="client-search" className="sr-only">Search clients</label>
      <input
        id="client-search"
        name="q"
        type="search"
        inputMode="search"
        autoComplete="off"
        className="peer block w-full rounded-md border border-gray-200 py-3 pl-10 text-base sm:text-lg placeholder:text-gray-500 outline-2"
        placeholder="Name, street, house number, email, phone..."
        defaultValue={searchParams.get('q') ?? ""}
        onChange={(e) => search(e.target.value)}
      />
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
    </form>
  );
}

export default ClientSearchBox;
