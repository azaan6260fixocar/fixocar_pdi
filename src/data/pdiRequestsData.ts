import { PdiRequestRecord } from '../types/pdi';

export function generateUniquePdiId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `PDI-${y}-${suffix}`;
}

export function generateUniqueCustomerId(): string {
  const num = String(Math.floor(10000 + Math.random() * 89999));
  return `CUST-${num}`;
}

export const INITIAL_ALLOTTED_PDI_REQUESTS: PdiRequestRecord[] = [
  {
    pdiId: 'PDI-2026-4801',
    customer: {
      customerId: 'CUST-10482',
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@example.com',
      phone: '+91 98204 51732',
    },
    scheduledSlot: 'Today · 10:30 AM',
    dealershipLocation: 'Apex Volkswagen Delivery Bay — Bengaluru',
    make: 'Volkswagen',
    model: 'ID.4',
    variant: 'Pro Performance 77 kWh',
    color: 'Glacier White Metallic',
    odometerKm: '14',
    vinNumber: 'WVGZZZE23NK401234',
    powertrain: 'EV',
    status: 'Assigned',
    priorityNote: 'EV delivery bay — inspect HV skid plate, CCS2 port & colour shade.',
  },
  {
    pdiId: 'PDI-2026-4802',
    customer: {
      customerId: 'CUST-10519',
      name: 'Ananya Kulkarni',
      email: 'ananya.kulkarni@example.com',
      phone: '+91 98451 62089',
    },
    scheduledSlot: 'Today · 12:15 PM',
    dealershipLocation: 'Navnit Motors Stockyard — Hosur Road',
    make: 'BMW',
    model: 'X3',
    variant: 'xDrive30i M Sport',
    color: 'Alpine White',
    odometerKm: '18',
    vinNumber: 'WBA31AL03N5L87492',
    powertrain: 'ICE',
    status: 'Assigned',
    priorityNote: 'Check cold-start idle, engine oil & coolant levels, and paint microns.',
  },
  {
    pdiId: 'PDI-2026-4803',
    customer: {
      customerId: 'CUST-10544',
      name: 'Vikramaditya Nair',
      email: 'vikram.nair@example.com',
      phone: '+91 97412 88340',
    },
    scheduledSlot: 'Today · 02:45 PM',
    dealershipLocation: 'KHT Motors PDI Yard — Whitefield',
    make: 'Tata',
    model: 'Nexon',
    variant: 'Fearless+ S 1.2 Turbo AMT',
    color: 'Daytona Grey',
    odometerKm: '19',
    vinNumber: 'MAT627149RKP41802',
    powertrain: 'AMT',
    status: 'Assigned',
    priorityNote: 'Verify AMT creep/shift calibration, ORVM actuators & central locking.',
  },
  {
    pdiId: 'PDI-2026-4804',
    customer: {
      customerId: 'CUST-10571',
      name: 'Meera Subramanian',
      email: 'meera.subramanian@example.com',
      phone: '+91 99002 31485',
    },
    scheduledSlot: 'Today · 04:30 PM',
    dealershipLocation: 'Trident Hyundai EV Hub — Indiranagar',
    make: 'Hyundai',
    model: 'Creta EV',
    variant: 'Excellence LR 51.4 kWh',
    color: 'Abyss Black',
    odometerKm: '11',
    vinNumber: 'MALBM51BLPM094821',
    powertrain: 'EV',
    status: 'Assigned',
    priorityNote: 'Customer requested close check of black clearcoat and regen braking.',
  },
];
