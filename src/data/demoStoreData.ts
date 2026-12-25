import { Timestamp } from 'firebase/firestore';
import type {
  InventoryItem,
  Licence,
  Pharmacist,
  PharmacyService,
  PharmacyType,
  StoreProfile,
} from '@/src/types/pharma';
import { DEFAULT_SECTIONS_VISIBLE } from '@/src/types/pharma';

export interface DemoMedicineSeed {
  name: string;
  brandName: string;
  genericName: string;
  category: string;
  availability: InventoryItem['availability'];
  manufacturer: string;
  ptr: number;
  ptc: number;
  mrp: number;
}

export const DEMO_SERVICES_SEED: PharmacyService[] = [
  {
    title: 'Prescription dispensing',
    description:
      'Counter dispensing against valid prescriptions with clear dosage checks and labelling from our registered pharmacist.',
  },
  {
    title: 'Availability check before you visit',
    description:
      'Search our updated medicine list online so you can check likely availability before making a trip to the store.',
  },
  {
    title: 'Everyday wellness & first aid',
    description:
      'Common OTC relief, vitamins, digestive aids, personal care items, and home first-aid essentials kept organized by aisle.',
  },
  {
    title: 'Direct counter guidance',
    description:
      'Speak directly with our pharmacist on phone or WhatsApp during opening hours for basic product enquiries.',
  },
];

// Visibly marked DEMO ONLY placeholder licences — never real government licence numbers
export const DEMO_LICENCES_SEED: Array<{
  licenceNumber: string;
  licenceType: string;
  holderName: string;
  premisesAddress: string;
  issuedDate: string;
  validUntil: string;
  hasDocument: boolean;
  isPublished: boolean;
}> = [
  {
    licenceNumber: 'DEMO-UP-20-PLACEHOLDER',
    licenceType: 'Form 20 (Retail Allopathic) — DEMO ONLY',
    holderName: 'Sample Pharmacy Proprietor (DEMO)',
    premisesAddress: 'Shop 00, Sample Market Road, Gomti Nagar, Lucknow, Uttar Pradesh 226010 (Demo Address)',
    issuedDate: '2025-01-01',
    validUntil: '2030-12-31',
    hasDocument: false,
    isPublished: true,
  },
  {
    licenceNumber: 'DEMO-UP-21-PLACEHOLDER',
    licenceType: 'Form 21 (Schedule C & C1) — DEMO ONLY',
    holderName: 'Sample Pharmacy Proprietor (DEMO)',
    premisesAddress: 'Shop 00, Sample Market Road, Gomti Nagar, Lucknow, Uttar Pradesh 226010 (Demo Address)',
    issuedDate: '2025-01-01',
    validUntil: '2030-12-31',
    hasDocument: false,
    isPublished: true,
  },
];

// Visibly marked DEMO ONLY pharmacist profile
export const DEMO_PHARMACISTS_SEED: Array<{
  fullName: string;
  qualification: string;
  registrationNumber: string;
  registrationCouncil: string;
  isActive: boolean;
  isVerified: boolean;
  isPublished: boolean;
}> = [
  {
    fullName: 'Ananya Verma (Demo Profile)',
    qualification: 'B.Pharm · Chief Pharmacist (Sample)',
    registrationNumber: 'DEMO-ONLY-REG-0001',
    registrationCouncil: 'Uttar Pradesh Pharmacy Council (Demo Placeholder)',
    isActive: true,
    isVerified: true,
    isPublished: true,
  },
  {
    fullName: 'Rohan Srivastava (Demo Profile)',
    qualification: 'D.Pharm · Dispensing Pharmacist (Sample)',
    registrationNumber: 'DEMO-ONLY-REG-0002',
    registrationCouncil: 'Uttar Pradesh Pharmacy Council (Demo Placeholder)',
    isActive: true,
    isVerified: true,
    isPublished: true,
  },
];

// 28 sample medicine entries spanning all 7 requested categories
export const DEMO_INVENTORY_SEED: DemoMedicineSeed[] = [
  // Pain relief (4)
  { name: 'ReliefTab 650', brandName: 'ReliefTab', genericName: 'Paracetamol 650 mg (Sample)', category: 'Pain relief', availability: 'available', manufacturer: 'Demo Pharma Labs', ptr: 24.0, ptc: 28.5, mrp: 34.0 },
  { name: 'CalmAche Plus', brandName: 'CalmAche', genericName: 'Ibuprofen 400 mg + Paracetamol 325 mg (Sample)', category: 'Pain relief', availability: 'available', manufacturer: 'Sample Health Pvt Ltd', ptr: 35.0, ptc: 41.0, mrp: 48.0 },
  { name: 'FlexEase Gel 30g', brandName: 'FlexEase', genericName: 'Diclofenac Diethylamine + Menthol Gel (Sample)', category: 'Pain relief', availability: 'available', manufacturer: 'DemoCare Formulations', ptr: 86.0, ptc: 102.0, mrp: 119.0 },
  { name: 'SootheBalm Strong', brandName: 'SootheBalm', genericName: 'Eucalyptus + Camphor + Wintergreen Oil (Sample)', category: 'Pain relief', availability: 'unverified', manufacturer: 'HerbDemo Wellness', ptr: 42.0, ptc: 50.0, mrp: 58.0 },

  // Cold and cough (4)
  { name: 'ClearBreath Syrup 100ml', brandName: 'ClearBreath', genericName: 'Ambroxol + Guaifenesin + Levosalbutamol (Sample)', category: 'Cold and cough', availability: 'available', manufacturer: 'Demo Pharma Labs', ptr: 88.0, ptc: 104.0, mrp: 122.0 },
  { name: 'NosoMist Saline Spray', brandName: 'NosoMist', genericName: 'Isotonic Sodium Chloride 0.65% Nasal Spray (Sample)', category: 'Cold and cough', availability: 'available', manufacturer: 'PureSample Care', ptr: 54.0, ptc: 64.0, mrp: 76.0 },
  { name: 'HoneyMint Lozenges', brandName: 'HoneyMint', genericName: 'Amylmetacresol + Dichlorobenzyl Alcohol (Sample)', category: 'Cold and cough', availability: 'available', manufacturer: 'HerbDemo Wellness', ptr: 28.0, ptc: 34.0, mrp: 40.0 },
  { name: 'AllerQuiet 10', brandName: 'AllerQuiet', genericName: 'Cetirizine Hydrochloride 10 mg (Sample)', category: 'Cold and cough', availability: 'unavailable', manufacturer: 'Sample Health Pvt Ltd', ptr: 16.0, ptc: 19.0, mrp: 24.0 },

  // Vitamins and supplements (4)
  { name: 'DailyVital D3 + Calcium', brandName: 'DailyVital', genericName: 'Calcium Carbonate 500 mg + Vitamin D3 (Sample)', category: 'Vitamins and supplements', availability: 'available', manufacturer: 'NutriDemo Labs', ptr: 96.0, ptc: 112.0, mrp: 135.0 },
  { name: 'B-Core Forte', brandName: 'B-Core', genericName: 'Vitamin B-Complex + Vitamin C + Zinc (Sample)', category: 'Vitamins and supplements', availability: 'available', manufacturer: 'NutriDemo Labs', ptr: 39.0, ptc: 46.0, mrp: 55.0 },
  { name: 'ChewC 500', brandName: 'ChewC', genericName: 'Ascorbic Acid 500 mg Chewable Tablets (Sample)', category: 'Vitamins and supplements', availability: 'available', manufacturer: 'DemoCare Formulations', ptr: 22.0, ptc: 26.0, mrp: 32.0 },
  { name: 'OmegaPure Softgels', brandName: 'OmegaPure', genericName: 'Omega-3 Fatty Acids EPA/DHA 1000 mg (Sample)', category: 'Vitamins and supplements', availability: 'unverified', manufacturer: 'NutriDemo Labs', ptr: 260.0, ptc: 298.0, mrp: 349.0 },

  // Digestive health (4)
  { name: 'GastoShield-D', brandName: 'GastoShield', genericName: 'Pantoprazole 40 mg + Domperidone 30 mg (Sample)', category: 'Digestive health', availability: 'available', manufacturer: 'Sample Health Pvt Ltd', ptr: 142.0, ptc: 168.0, mrp: 195.0 },
  { name: 'MintCalm Antacid Gel', brandName: 'MintCalm', genericName: 'Magnesium Hydroxide + Simethicone (Sample)', category: 'Digestive health', availability: 'available', manufacturer: 'Demo Pharma Labs', ptr: 118.0, ptc: 138.0, mrp: 162.0 },
  { name: 'HydraSalt ORS Sachet', brandName: 'HydraSalt', genericName: 'WHO Formula Oral Rehydration Salts 21.8g (Sample)', category: 'Digestive health', availability: 'available', manufacturer: 'PureSample Care', ptr: 15.0, ptc: 18.0, mrp: 22.0 },
  { name: 'BioGut Probiotic', brandName: 'BioGut', genericName: 'Lactobacillus & Saccharomyces Boulardii (Sample)', category: 'Digestive health', availability: 'available', manufacturer: 'NutriDemo Labs', ptr: 132.0, ptc: 154.0, mrp: 179.0 },

  // First aid (4)
  { name: 'SafeGuard Antiseptic 100ml', brandName: 'SafeGuard', genericName: 'Povidone-Iodine 5% w/v Solution (Sample)', category: 'First aid', availability: 'available', manufacturer: 'DemoCare Formulations', ptr: 78.0, ptc: 92.0, mrp: 108.0 },
  { name: 'FlexStrip Washproof Bandages', brandName: 'FlexStrip', genericName: 'Assorted Sterile Adhesive Bandages — Pack of 20 (Sample)', category: 'First aid', availability: 'available', manufacturer: 'MedDemo Supplies', ptr: 36.0, ptc: 44.0, mrp: 52.0 },
  { name: 'SterileGauze Roll 10cm', brandName: 'SterileGauze', genericName: 'Absorbent Cotton Gauze Bandage (Sample)', category: 'First aid', availability: 'available', manufacturer: 'MedDemo Supplies', ptr: 25.0, ptc: 30.0, mrp: 36.0 },
  { name: 'CoolBurn Soothing Cream', brandName: 'CoolBurn', genericName: 'Silver Sulfadiazine 1% Cream 15g (Sample)', category: 'First aid', availability: 'unavailable', manufacturer: 'DemoCare Formulations', ptr: 58.0, ptc: 68.0, mrp: 79.0 },

  // Personal care (4)
  { name: 'GentleClean Hand Wash', brandName: 'GentleClean', genericName: 'Mild Antimicrobial Liquid Hand Wash 250ml (Sample)', category: 'Personal care', availability: 'available', manufacturer: 'PureSample Care', ptr: 72.0, ptc: 86.0, mrp: 99.0 },
  { name: 'DermaSoft Barrier Lotion', brandName: 'DermaSoft', genericName: 'Fragrance-Free Ceramide Moisturiser 100ml (Sample)', category: 'Personal care', availability: 'available', manufacturer: 'DemoCare Formulations', ptr: 185.0, ptc: 215.0, mrp: 249.0 },
  { name: 'SunShield Daily SPF 50', brandName: 'SunShield', genericName: 'Broad-Spectrum Matte Sunscreen Gel 50g (Sample)', category: 'Personal care', availability: 'available', manufacturer: 'PureSample Care', ptr: 240.0, ptc: 279.0, mrp: 325.0 },
  { name: 'LipBalm Repair Stick', brandName: 'LipBalm', genericName: 'Petrolatum + Shea Butter Lip Care 4.5g (Sample)', category: 'Personal care', availability: 'available', manufacturer: 'HerbDemo Wellness', ptr: 65.0, ptc: 76.0, mrp: 89.0 },

  // Healthcare essentials (4)
  { name: 'ThermoSure Digital Thermometer', brandName: 'ThermoSure', genericName: 'Flexible-Tip Oral/Axillary Digital Thermometer (Sample)', category: 'Healthcare essentials', availability: 'available', manufacturer: 'MedDemo Supplies', ptr: 145.0, ptc: 175.0, mrp: 210.0 },
  { name: 'PulseCheck Fingertip Oximeter', brandName: 'PulseCheck', genericName: 'LED SpO2 & Pulse Rate Monitor (Sample)', category: 'Healthcare essentials', availability: 'available', manufacturer: 'MedDemo Supplies', ptr: 690.0, ptc: 820.0, mrp: 990.0 },
  { name: 'ComfortMask 3-Ply (Box of 50)', brandName: 'ComfortMask', genericName: 'Disposable Melt-Blown Face Masks (Sample)', category: 'Healthcare essentials', availability: 'available', manufacturer: 'MedDemo Supplies', ptr: 110.0, ptc: 135.0, mrp: 160.0 },
  { name: 'VaporEase Steam Inhaler', brandName: 'VaporEase', genericName: 'Electric Facial & Nasal Steam Vaporizer (Sample)', category: 'Healthcare essentials', availability: 'unverified', manufacturer: 'MedDemo Supplies', ptr: 290.0, ptc: 340.0, mrp: 399.0 },
];

export const DEMO_PROFILE_SEED = {
  name: 'OurPharma',
  tagline: 'Your neighbourhood pharmacy, always here for you.',
  welcomeMessage:
    'Check medicine availability before you visit, explore everyday health categories, review our pharmacy information, and reach our counter in Lucknow.',
  aboutHeading: 'A calm, approachable neighbourhood pharmacy built around clear information',
  aboutStory:
    'This demonstration website illustrates how an independent medical store in Lucknow can present its identity, medicine categories, availability list, pharmacist details, opening hours, and contact options online—without turning into a cluttered marketplace or ordering app.',
  pharmacyType: 'retail' as PharmacyType,
  hospitalDepartment: 'Institutional Dispensing Counter (Demo)',
  hospitalNotes:
    'When Hospital Mode is enabled, this section and the PTR / PTC / MRP pricing columns appear automatically for clinic and institutional stores.',
  logoUrl: '',
  brandPrimaryColor: '#172D40',
  brandAccentColor: '#287C78',
  address: 'Shop 00, Sample Market Road, Gomti Nagar (Demo Address)',
  city: 'Lucknow',
  state: 'Uttar Pradesh',
  pincode: '226010',
  phone: '+91 00000 00000',
  whatsapp: '910000000000',
  contactEmail: 'demo@ourpharma.example',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gomti+Nagar+Lucknow+Uttar+Pradesh',
  licenceHolderName: 'Sample Pharmacy Proprietor (DEMO)',
  openingHours: {
    mon: { open: '08:30', close: '21:30', closed: false },
    tue: { open: '08:30', close: '21:30', closed: false },
    wed: { open: '08:30', close: '21:30', closed: false },
    thu: { open: '08:30', close: '21:30', closed: false },
    fri: { open: '08:30', close: '21:30', closed: false },
    sat: { open: '08:30', close: '21:30', closed: false },
    sun: { open: '09:30', close: '20:00', closed: false },
  },
  sectionsVisible: DEFAULT_SECTIONS_VISIBLE,
  inventoryUpdateIntervalDays: 7,
  services: DEMO_SERVICES_SEED,
  isDemo: true,
  isPublished: true,
};

export function getDemoPublicBundle(modeOverride?: PharmacyType): {
  profile: StoreProfile;
  licences: Licence[];
  pharmacists: Pharmacist[];
  inventory: InventoryItem[];
} {
  const nowTs = Timestamp.now();
  const profile: StoreProfile = {
    ...DEMO_PROFILE_SEED,
    pharmacyType: modeOverride ?? DEMO_PROFILE_SEED.pharmacyType,
    lastVerifiedAt: nowTs,
    lastInventoryUpdatedAt: nowTs,
    createdAt: nowTs,
    updatedAt: nowTs,
  };

  const licences: Licence[] = DEMO_LICENCES_SEED.map((lic, idx) => ({
    id: `demo-lic-${idx + 1}`,
    ...lic,
    createdAt: nowTs,
    updatedAt: nowTs,
  }));

  const pharmacists: Pharmacist[] = DEMO_PHARMACISTS_SEED.map((ph, idx) => ({
    id: `demo-ph-${idx + 1}`,
    ...ph,
    photoUrl: '',
    photoStoragePath: '',
    createdAt: nowTs,
    updatedAt: nowTs,
  }));

  const inventory: InventoryItem[] = DEMO_INVENTORY_SEED.map((item, idx) => ({
    id: `demo-inv-${idx + 1}`,
    ...item,
    isPublished: true,
    createdAt: nowTs,
    updatedAt: nowTs,
  })).sort((a, b) => a.name.localeCompare(b.name));

  return { profile, licences, pharmacists, inventory };
}
