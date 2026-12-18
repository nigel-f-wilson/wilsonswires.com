// ICONS
import { EnvelopeIcon, FolderIcon, MapPinIcon, PhoneIcon, WrenchScrewdriverIcon } from '@heroicons/react/20/solid';

import { billingAddress, type ClientSummary } from '@/app/lib/clients';
import { formatPhone } from '@/app/lib/validation';

interface BadgeProps {
  label: string;
  tone: 'red' | 'yellow' | 'gray';
}

const Badge: React.FC<BadgeProps> = ({ label, tone }) => {
  const tones = {
    red: "bg-red-main text-white",
    yellow: "bg-yellow-main text-black",
    gray: "bg-gray-200 text-gray-700",
  };
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{label}</span>;
}

const SOURCE_LABELS = { website: 'Website signup', google_form: 'Google Form', drive_folder: 'Drive folder' };

interface ClientCardProps {
  client: ClientSummary;
}

const ClientCard: React.FC<ClientCardProps> = ({ client }) => {
  const address = billingAddress(client);
  const title = client.businessName ?? client.name;
  return (
    <li className={`rounded-lg border bg-white p-4 ${client.doNotContact ? "border-red-main border-2" : "border-gray-200"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-semibold text-black">{title}</span>
        {client.doNotContact && <Badge label="DO NOT WORK OR EMAIL" tone="red" />}
        {client.status && <Badge label={client.status} tone="gray" />}
        {client.email && !client.emailVerified && client.source === 'website' && <Badge label="Email not verified" tone="yellow" />}
      </div>
      {client.businessName && client.name !== client.businessName && <div className="text-gray-700">c/o {client.name}</div>}

      <div className="mt-2 flex flex-col gap-1 text-sm sm:text-base">
        {client.phone && (
          <a href={`tel:${client.phone}`} className="flex items-center gap-2 text-blue-main hover:underline">
            <PhoneIcon className="h-4 w-4 shrink-0" />{formatPhone(client.phone)}
          </a>
        )}
        {client.email && (
          <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-blue-main hover:underline break-all">
            <EnvelopeIcon className="h-4 w-4 shrink-0" />{client.email}
          </a>
        )}
        {address && (
          <span className="flex items-center gap-2 text-gray-800"><MapPinIcon className="h-4 w-4 shrink-0" />{address}</span>
        )}
        {client.workAddress && client.workAddress !== client.billingStreet && (
          <span className="flex items-center gap-2 text-gray-800"><WrenchScrewdriverIcon className="h-4 w-4 shrink-0" />Work: {client.workAddress}</span>
        )}
        {client.driveFolderUrl && (
          <a href={client.driveFolderUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-main hover:underline">
            <FolderIcon className="h-4 w-4 shrink-0" />Drive folder
          </a>
        )}
      </div>

      {client.notes && (
        <details className="mt-2 text-sm text-gray-700">
          <summary className="cursor-pointer select-none">Notes</summary>
          <p className="mt-1 whitespace-pre-line">{client.notes}</p>
        </details>
      )}
      <div className="mt-2 text-xs text-gray-500">{SOURCE_LABELS[client.source]}</div>
    </li>
  );
}

export default ClientCard;
