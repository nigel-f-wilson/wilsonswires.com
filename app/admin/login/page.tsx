import { redirect } from 'next/navigation';

// My Components
import AdminLoginForm from '@/app/ui/adminLoginForm';
import { isAdmin } from '@/app/lib/adminAuth';

const AdminLoginPage = async () => {
  if (await isAdmin()) redirect('/admin');
  return (
    <main id="admin-login-page" className="flex flex-col">
      <div id="header-text" className="flex justify-center p-8 text-black leading-none text-[3rem] sm:text-[5rem]">
        Admin
      </div>
      <AdminLoginForm />
    </main>
  );
}

export default AdminLoginPage;
