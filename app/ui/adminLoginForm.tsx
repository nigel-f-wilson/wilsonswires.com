'use client';

// Hooks
import React, { useActionState } from 'react';

// ICONS
import { LockClosedIcon } from '@heroicons/react/20/solid';

// Server Actions
import { adminLogin, type AdminLoginState } from '@/app/lib/adminActions';


// STYLE CLASSES
const inputClasses = "peer block w-full rounded-md border border-gray-200 pl-4 text-base sm:text-lg placeholder:text-gray-500 outline-2"


const initialState: AdminLoginState = {};

const AdminLoginForm: React.FC = ({}) => {
  const [state, formAction, isPending] = useActionState(adminLogin, initialState);

  return (
    <form action={formAction} className="flex flex-col w-full max-w-md self-center rounded-lg bg-gray-50 p-6 mx-4 mb-8">
      {state.error && (
        <p role="alert" className="mb-4 rounded-md border border-red-main bg-white p-3 text-base font-medium text-red-main">
          {state.error}
        </p>
      )}
      <label className="flex flex-col mb-4">
        <span className="text-xl mb-1">Email:</span>
        <input id="email" type="email" name="email" className={inputClasses}
          defaultValue={state.email ?? ""} autoComplete="username" required />
      </label>
      <label className="flex flex-col mb-6">
        <span className="text-xl mb-1">Password:</span>
        <input id="password" type="password" name="password" className={inputClasses}
          autoComplete="current-password" required />
      </label>
      <button type="submit" aria-disabled={isPending} disabled={isPending} className="flex h-10 w-fit self-center items-center rounded-lg bg-blue-500 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 active:bg-blue-600 aria-disabled:cursor-not-allowed aria-disabled:opacity-50">
        <LockClosedIcon className="mr-4 h-5 w-5 text-gray-50 " />
        {isPending ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}

export default AdminLoginForm;
