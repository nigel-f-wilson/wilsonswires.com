'use client';

// Hooks
import React, { useActionState } from 'react';
import Link from 'next/link';

// ICONS
import { CheckCircleIcon, MagnifyingGlassIcon, UserPlusIcon } from '@heroicons/react/20/solid';

// Server Actions
import { checkForAccount, type AccountCheckState } from '@/app/lib/actions';


// STYLE CLASSES
const inputClasses = "peer block w-full rounded-md border border-gray-200 pl-4 text-base sm:text-lg placeholder:text-gray-500 outline-2"
const buttonClasses = "flex h-10 w-fit items-center rounded-lg bg-blue-500 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:bg-blue-600 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"


const initialState: AccountCheckState = { status: 'idle' };

const AccountCheckForm: React.FC = ({}) => {
  const [state, formAction, isPending] = useActionState(checkForAccount, initialState);

  return (
    <div className="flex flex-col items-center gap-6 rounded-lg bg-gray-50 p-6 mx-4 mb-8">
      <form action={formAction} className="flex flex-col w-full max-w-xl">
        <label className="flex flex-col mb-4">
          <span className="text-xl mb-1">Your Email Address:</span>
          <input id="email" type="email" name="email" className={inputClasses}
            placeholder="The full email address you gave us"
            defaultValue={state.email ?? ""}
            autoComplete="email" inputMode="email" maxLength={254} required />
        </label>
        {/* SPAM TRAP: hidden from people, filled in by bots */}
        <div className="hidden" aria-hidden="true">
          <label>Leave this field empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        {state.status === 'error' && (
          <p role="alert" className="mb-4 text-base font-medium text-red-main">{state.message}</p>
        )}
        <button type="submit" aria-disabled={isPending} disabled={isPending} className={`${buttonClasses} self-center`}>
          <MagnifyingGlassIcon className="mr-4 h-5 w-5 text-gray-50 " />
          {isPending ? "Checking..." : "Check"}
        </button>
      </form>

      {state.status === 'found' && (
        <div id="account-found" role="status" className="flex flex-col items-center text-center">
          <CheckCircleIcon className="h-10 w-10 text-blue-main mb-2" />
          <span className="text-2xl">Yes, you have an account with us.</span>
          <span className="text-lg">There is a client account for {state.email}.</span>
        </div>
      )}
      {state.status === 'not-found' && (
        <div id="account-not-found" role="status" className="flex flex-col items-center text-center gap-3">
          <span className="text-2xl">We don&apos;t have an account for {state.email ?? "that address"}.</span>
          <span className="text-lg">Check the spelling, try another address you may have used, or set one up.</span>
          <Link href="/new-client" className={buttonClasses}>
            <UserPlusIcon className="mr-4 h-5 w-5 text-gray-50 " />New Client Form
          </Link>
        </div>
      )}
    </div>
  );
}

export default AccountCheckForm;
