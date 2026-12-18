// ICONS
import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/20/solid';

import { requireAdmin } from '@/app/lib/adminAuth';
import { adminLogout } from '@/app/lib/adminActions';

interface LayoutProps {
  children: React.ReactNode;
}

// Every page in this folder is for the admin only.
const SignedInAdminLayout = async ({ children }: LayoutProps) => {
  await requireAdmin();
  return (
    <div id="admin" className="flex flex-col">
      <div className="flex items-center justify-between px-4 pt-4">
        <span className="text-2xl sm:text-3xl text-black">Admin</span>
        <form action={adminLogout}>
          <button type="submit" className="flex items-center rounded-lg px-3 py-2 text-sm font-medium text-blue-main hover:bg-gray-100">
            <ArrowRightStartOnRectangleIcon className="mr-2 h-5 w-5" />
            Sign Out
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}

export default SignedInAdminLayout;
