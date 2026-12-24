import { useMemo } from 'react';
import { useCrmData } from '../../context/CrmDataContext';
import MasterCrudPage from './components/MasterCrudPage';

function formatMasterDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${dd}-${mm}-${yyyy} ${time}`;
}

export function ItemsMasterPage() {
  const { items } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Name', placeholder: 'e.g. 1.5 HP TOOFAN', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. 24670', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="categories"
      title="Category Master"
      subtitle="Comprehensive list of categories and codes for complaint creation and updating."
      exportName="Ujala_Category_Master"
      records={items}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Category"
      modalEntityLabel="Category"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}

export function ReasonsMasterPage() {
  const { reasons } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Reason', placeholder: 'e.g. PUMP SEIZE', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. 24753', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Reason', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="reasons"
      title="Reason Master"
      subtitle="Comprehensive list of reasons and codes for complaint creation and updating."
      exportName="Ujala_Reasons_Master"
      records={reasons}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Reason"
      modalEntityLabel="Reason"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}

export function SolutionsMasterPage() {
  const { solutions } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Solution', placeholder: 'e.g. 16MM SEAL & NRV CHANGED', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. 25045', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );

  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Solution', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="solutions"
      title="Solution Master"
      subtitle="Comprehensive list of solutions and codes for complaint creation and updating."
      exportName="Ujala_Solutions_Master"
      records={solutions}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Solution"
      modalEntityLabel="Solution"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}

export function TechniciansMasterPage() {
  const { technicians } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Technician Name', placeholder: 'e.g. PARVEZ', required: true },
      { name: 'designation', label: 'Designation', placeholder: 'e.g. Field Technician', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );

  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'designation', header: 'Designation', cell: (i) => <span className="text-gray-700">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="technicians"
      title="Technician Management"
      subtitle="A comprehensive list of technicians for task assignments based on their field of expertise."
      exportName="Ujala_Technicians"
      records={technicians}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Technician"
      modalEntityLabel="Technician"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}

export function PurchasePlacesMasterPage() {
  const { purchasePlaces } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Place Name', placeholder: 'e.g. Jaipur Appliance', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. JPR_APL', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Place Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="purchase-places"
      title="Purchase Store/Shop/Place Master"
      subtitle="Comprehensive list of Store, Shop, Place and codes for complaint creation and updating."
      exportName="Ujala_Purchase_Places"
      records={purchasePlaces}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Purchase Place"
      modalEntityLabel="Purchase Place"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}

export function ServiceStationsMasterPage() {
  const { serviceStations } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Service', placeholder: 'e.g. Master Mechanics', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. MAS_MEC', required: true },
      { name: 'active', label: 'Status', type: 'status', defaultValue: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono font-bold text-[#5b189b]">{i.getValue()}</span> },
      { accessorKey: 'createdAt', header: 'Date', cell: (i) => <span className="text-gray-600 whitespace-nowrap">{formatMasterDate(i.getValue())}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      resource="service-stations"
      title="Service Station Master"
      subtitle="Manage and oversee service centers' names and details."
      exportName="Ujala_Service_Stations"
      records={serviceStations}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Service Station"
      modalEntityLabel="Service Station"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
    />
  );
}
