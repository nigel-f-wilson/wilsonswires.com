// My Components
import AccountCheckForm from '@/app/ui/accountCheckForm';

interface PageProps {
  // children: React.ReactNode;
}

// For returning customers: "Do I already have an account?"
const ClientPage: React.FC<PageProps> = ({}) => {
  return (
    <main id="client-page" className="flex flex-col">
      <div id="header-text" className="flex justify-center p-8 text-black text-center leading-none text-[3rem] sm:text-[5rem] md:text-[6rem]">
        Returning Clients
      </div>
      <p className="mx-4 mb-4 text-center text-lg">Enter your email address to check whether you already have a client account with us.</p>
      <AccountCheckForm />
    </main>
  );
}

export default ClientPage;
