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
  const { items, setItems } = useCrmData();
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
      title="Category Master"
      subtitle="Comprehensive list of categories and codes for complaint creation and updating."
      exportName="Ujala_Category_Master"
      records={items}
      setRecords={setItems}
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
  const { reasons, setReasons } = useCrmData();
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
      title="Reason Master"
      subtitle="Comprehensive list of reasons and codes for complaint creation and updating."
      exportName="Ujala_Reasons_Master"
      records={reasons}
      setRecords={setReasons}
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
  const { solutions, setSolutions } = useCrmData();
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
      title="Solution Master"
      subtitle="Comprehensive list of solutions and codes for complaint creation and updating."
      exportName="Ujala_Solutions_Master"
      records={solutions}
      setRecords={setSolutions}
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
  const { technicians, setTechnicians } = useCrmData();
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
      title="Technician Management"
      subtitle="A comprehensive list of technicians for task assignments based on their field of expertise."
      exportName="Ujala_Technicians"
      records={technicians}
      setRecords={setTechnicians}
      fields={fields}
      extraColumns={columns}
      formMode="modal"
      addButtonLabel="Add Technician"
      modalEntityLabel="Technician"
      showStatusColumn={true}
      inlineStatusDropdown={true}
      allowToggleActive={false}
      buildNewRecord={(form, existing) => ({
        ...form,
        id: `tech-${Date.now()}`,
        techCode: `TECH-${String(existing.length + 1).padStart(3, '0')}`,
        stationCode: '001',
        active: typeof form.active === 'boolean' ? form.active : true,
        createdAt: new Date().toISOString(),
      })}
    />
  );
}

export function PurchasePlacesMasterPage() {
  const { purchasePlaces, setPurchasePlaces } = useCrmData();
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
      title="Purchase Store/Shop/Place Master"
      subtitle="Comprehensive list of Store, Shop, Place and codes for complaint creation and updating."
      exportName="Ujala_Purchase_Places"
      records={purchasePlaces}
      setRecords={setPurchasePlaces}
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
  const { serviceStations, setServiceStations } = useCrmData();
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
      title="Service Station Master"
      subtitle="Manage and oversee service centers' names and details."
      exportName="Ujala_Service_Stations"
      records={serviceStations}
      setRecords={setServiceStations}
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
