import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import {
  Category,
  Counter,
  PurchasePlace,
  Reason,
  ServiceStation,
  Solution,
  Technician,
} from '../models/index.js';

const SEED_DATA = [
  {
    label: 'Service Stations',
    model: ServiceStation,
    keyField: 'code',
    docs: [
      { name: 'DELHI - NCR', code: '001', address: 'Okhla Industrial Area, New Delhi', active: true },
      { name: 'RAJASTHAN', code: '002', address: 'Vishwakarma Industrial Area, Jaipur', active: true },
      { name: 'HARAYANA', code: '003', address: 'Sector 15A, Faridabad, Haryana', active: true },
    ],
  },
  {
    label: 'Categories',
    model: Category,
    keyField: 'code',
    docs: [
      { name: '1.5 HP TOOFAN', code: '24670', warrantyMonths: 12, active: true },
      { name: '1.0/10 ST OIL', code: '24673', warrantyMonths: 12, active: true },
      { name: '1.5/15 ST OIL', code: '24674', warrantyMonths: 12, active: true },
      { name: 'SHALLOW WELL 1.0 HP', code: '24681', warrantyMonths: 12, active: true },
      { name: 'TOOFAN PLUS 2.0 HP', code: '24692', warrantyMonths: 18, active: true },
      { name: 'SEWAGE SUBMERSIBLE', code: '24701', warrantyMonths: 12, active: true },
    ],
  },
  {
    label: 'Reasons',
    model: Reason,
    keyField: 'code',
    docs: [
      { name: 'PUMP SEIZE', code: '24753', category: 'Mechanical', active: true },
      { name: 'MOTOR JAM', code: '24754', category: 'Mechanical', active: true },
      { name: 'IMPELLER FAULT', code: '24759', category: 'Hydraulic', active: true },
      { name: 'O-RING FAULT', code: '24762', category: 'Seal & Gasket', active: true },
      { name: 'LOW PRESSURE & BEARING SOUND', code: '24766', category: 'Mechanical', active: true },
      { name: 'YELLOW/RED WIRE DEFECT', code: '24771', category: 'Electrical', active: true },
      { name: 'FALSE COMPLAINT', code: '24780', category: 'General', active: true },
    ],
  },
  {
    label: 'Solutions',
    model: Solution,
    keyField: 'code',
    docs: [
      { name: '16MM SEAL & NRV CHANGED', code: '25045', active: true },
      { name: '6203 BEARING & 16MM SEAL CHANGED', code: '25048', active: true },
      { name: '28 MFD CAPACITOR REPLACED', code: '25052', active: true },
      { name: 'STATOR CHANGED', code: '25055', active: true },
      { name: 'IMPELLER CHANGED', code: '25060', active: true },
      { name: 'PUMP SET OK', code: '25064', active: true },
    ],
  },
  {
    label: 'Technicians',
    model: Technician,
    keyField: 'techCode',
    docs: [
      { techCode: 'TECH-001', name: 'PARVEZ', designation: 'Senior Field Tech', phone: '9811223344', stationCode: '001', area: 'East & Central Delhi', active: true },
      { techCode: 'TECH-002', name: 'RAMESH', designation: 'Field Technician', phone: '9811223355', stationCode: '001', area: 'South Delhi & Noida', active: true },
      { techCode: 'TECH-003', name: 'SUMER', designation: 'Field Technician', phone: '9811223366', stationCode: '001', area: 'North Delhi & Ghaziabad', active: true },
      { techCode: 'TECH-004', name: 'DILSHAD', designation: 'Field Technician', phone: '9811223377', stationCode: '003', area: 'Faridabad & Palwal', active: true },
      { techCode: 'TECH-005', name: 'TOFIQ-JAIPUR', designation: 'Regional Lead Tech', phone: '9829011223', stationCode: '002', area: 'Jaipur & Sikar', active: true },
      { techCode: 'TECH-006', name: 'MAHAVIR', designation: 'Field Technician', phone: '9829011224', stationCode: '002', area: 'Alwar & Bharatpur', active: true },
    ],
  },
  {
    label: 'Purchase Places',
    model: PurchasePlace,
    keyField: 'code',
    docs: [
      { name: 'SHARMA SANITARY', code: 'PS-101', active: true },
      { name: 'INDIA SALES', code: 'PS-102', active: true },
      { name: 'DEV TRADERS', code: 'PS-103', active: true },
      { name: 'GANPATI SANITARY', code: 'PS-104', active: true },
      { name: 'KISAN HARDWARE STORE', code: 'PS-105', active: true },
    ],
  },
];

async function seedMasters() {
  await connectDatabase();

  for (const group of SEED_DATA) {
    const ops = group.docs.map((doc) => ({
      updateOne: {
        filter: { [group.keyField]: doc[group.keyField] },
        update: { $setOnInsert: doc },
        upsert: true,
      },
    }));

    const result = await group.model.bulkWrite(ops);
    console.log(
      `${group.label}: inserted ${result.upsertedCount}, existing ${group.docs.length - result.upsertedCount}`
    );
  }

  const techCount = await Technician.countDocuments();
  await Counter.updateOne(
    { _id: 'technician_code_seq' },
    { $max: { seq: techCount } },
    { upsert: true }
  );

  await mongoose.disconnect();
}

seedMasters().catch(async (error) => {
  console.error('Master seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
