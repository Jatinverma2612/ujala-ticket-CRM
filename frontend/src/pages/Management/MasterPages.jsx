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
      { name: 'name', label: 'Category', placeholder: 'e.g. 1.5 HP TOOFAN', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. 24670', required: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Category', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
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
      showStatusColumn={false}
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
      {
        name: 'category',
        label: 'Category',
        type: 'select',
        defaultValue: 'Mechanical',
        options: [
          { value: 'Mechanical', label: 'Mechanical' },
          { value: 'Electrical', label: 'Electrical' },
          { value: 'Hydraulic', label: 'Hydraulic' },
          { value: 'Seal & Gasket', label: 'Seal & Gasket' },
          { value: 'General', label: 'General' },
        ],
      },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Reason', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      { accessorKey: 'category', header: 'Category' },
    ],
    []
  );

  return (
    <MasterCrudPage
      title="Reason Master"
      subtitle="Standardized fault reasons, categories and codes for fast booking."
      exportName="Ujala_Reasons_Master"
      records={reasons}
      setRecords={setReasons}
      fields={fields}
      extraColumns={columns}
    />
  );
}

export function SolutionsMasterPage() {
  const { solutions, setSolutions, reasons } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Solution', placeholder: 'e.g. 16MM SEAL & NRV CHANGED', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. 25045', required: true },
      {
        name: 'linkedReasonIds',
        label: 'Linked Fault Reasons',
        type: 'multiselect',
        colSpan: 2,
        placeholder: 'Link applicable reasons...',
        options: reasons.map((r) => ({ value: r.id, label: r.name, sublabel: r.code })),
      },
    ],
    [reasons]
  );

  const reasonNameMap = useMemo(
    () => Object.fromEntries(reasons.map((r) => [r.id, r.name])),
    [reasons]
  );

  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Solution', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
      {
        accessorKey: 'linkedReasonIds',
        header: 'Linked Reasons',
        cell: (i) => {
          const ids = i.getValue() || [];
          return ids.length
            ? ids.map((id) => reasonNameMap[id] || id).join(', ')
            : '-';
        },
      },
    ],
    [reasonNameMap]
  );

  return (
    <MasterCrudPage
      title="Solution Master"
      subtitle="Predefined field repairs, spare parts & linked complaint reasons."
      exportName="Ujala_Solutions_Master"
      records={solutions}
      setRecords={setSolutions}
      fields={fields}
      extraColumns={columns}
    />
  );
}

export function TechniciansMasterPage() {
  const { technicians, setTechnicians, serviceStations } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Technician Name', placeholder: 'e.g. PARVEZ', required: true },
      { name: 'designation', label: 'Designation', placeholder: 'e.g. Field Technician', required: true },
      { name: 'phone', label: 'Phone', placeholder: '10-digit mobile' },
      {
        name: 'stationCode',
        label: 'Service Station',
        type: 'select',
        defaultValue: serviceStations[0]?.code || '001',
        options: serviceStations.map((s) => ({ value: s.code, label: `${s.name} [${s.code}]` })),
      },
      { name: 'area', label: 'Operating Area', placeholder: 'e.g. East Delhi & Noida', colSpan: 2 },
    ],
    [serviceStations]
  );

  const columns = useMemo(
    () => [
      { accessorKey: 'techCode', header: 'Tech ID', cell: (i) => <span className="font-mono font-bold text-[#5b189b]">{i.getValue()}</span> },
      { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'designation', header: 'Designation' },
      { accessorKey: 'phone', header: 'Phone', cell: (i) => <span className="font-mono">{i.getValue() || '-'}</span> },
      { accessorKey: 'stationCode', header: 'Station', cell: (i) => <span className="font-mono">{i.getValue()}</span> },
      { accessorKey: 'area', header: 'Operating Area' },
    ],
    []
  );

  return (
    <MasterCrudPage
      title="Technician Management"
      subtitle="Field service technicians with auto-generated IDs, station mapping & active status."
      exportName="Ujala_Technicians"
      records={technicians}
      setRecords={setTechnicians}
      fields={fields}
      extraColumns={columns}
      buildNewRecord={(form, existing) => ({
        ...form,
        id: `tech-${Date.now()}`,
        techCode: `TECH-${String(existing.length + 1).padStart(3, '0')}`,
        active: true,
      })}
    />
  );
}

export function PurchasePlacesMasterPage() {
  const { purchasePlaces, setPurchasePlaces } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Place / Dealer Name', placeholder: 'e.g. SHARMA SANITARY', required: true },
      { name: 'code', label: 'Code', placeholder: 'e.g. PS-106', required: true },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Place / Store Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-gray-600">{i.getValue()}</span> },
    ],
    []
  );

  return (
    <MasterCrudPage
      title="Purchase Store / Shop / Place Master"
      subtitle="Authorised hardware shops, sanitary dealers & purchase store codes."
      exportName="Ujala_Purchase_Places"
      records={purchasePlaces}
      setRecords={setPurchasePlaces}
      fields={fields}
      extraColumns={columns}
    />
  );
}

export function ServiceStationsMasterPage() {
  const { serviceStations, setServiceStations } = useCrmData();
  const fields = useMemo(
    () => [
      { name: 'name', label: 'Service Station Name', placeholder: 'e.g. DELHI - NCR', required: true },
      { name: 'code', label: 'Station Code', placeholder: 'e.g. 001', required: true },
      { name: 'address', label: 'Station Address', placeholder: 'Regional hub address', colSpan: 2 },
    ],
    []
  );
  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-semibold text-gray-900">{i.getValue()}</span> },
      { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono font-bold text-[#5b189b]">{i.getValue()}</span> },
      { accessorKey: 'address', header: 'Address' },
    ],
    []
  );

  return (
    <MasterCrudPage
      title="Service Station Master"
      subtitle="Regional service centers & station codes used in Ticket ID generation."
      exportName="Ujala_Service_Stations"
      records={serviceStations}
      setRecords={setServiceStations}
      fields={fields}
      extraColumns={columns}
    />
  );
}
