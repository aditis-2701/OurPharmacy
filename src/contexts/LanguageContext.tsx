import React, { createContext, useContext, useState } from 'react';

type Lang = 'en' | 'hi';

interface Translations {
  [key: string]: {
    en: string;
    hi: string;
  };
}

const uiTranslations: Translations = {
  brandSubtitle: {
    en: 'Independent Medical Store',
    hi: 'स्वतंत्र मेडिकल स्टोर',
  },
  home: {
    en: 'Home',
    hi: 'होम',
  },
  about: {
    en: 'About',
    hi: 'हमारे बारे में',
  },
  medicines: {
    en: 'Medicines',
    hi: 'दवाइयां',
  },
  pharmacyInfo: {
    en: 'Pharmacy Info',
    hi: 'फ़ार्मेसी जानकारी',
  },
  pharmacist: {
    en: 'Pharmacist',
    hi: 'फार्मासिस्ट',
  },
  contact: {
    en: 'Contact',
    hi: 'संपर्क',
  },
  ownerLogin: {
    en: 'Owner Login',
    hi: 'ओनर लॉगिन',
  },
  viewMedicines: {
    en: 'View Medicines',
    hi: 'दवाइयां देखें',
  },
  contactPharmacy: {
    en: 'Contact Pharmacy',
    hi: 'फार्मेसी से संपर्क करें',
  },
  searchPlaceholder: {
    en: 'Search brand name, generic salt, or category...',
    hi: 'ब्रांड नाम, जेनेरिक साल्ट या श्रेणी खोजें...',
  },
  categoriesHeading: {
    en: 'Browse by Category',
    hi: 'श्रेणी के अनुसार देखें',
  },
  directoryHeading: {
    en: 'Medicine Inventory & Availability',
    hi: 'दवा सूची और उपलब्धता',
  },
  demoNotice: {
    en: 'Demonstration website — sample records only.',
    hi: 'प्रदर्शन वेबसाइट — केवल नमूना रिकॉर्ड।',
  },
  available: {
    en: 'Available',
    hi: 'उपलब्ध',
  },
  unavailable: {
    en: 'Unavailable',
    hi: 'अनुपलब्ध',
  },
  unverified: {
    en: 'Pending check',
    hi: 'जांच लंबित',
  },
  openingHours: {
    en: 'Opening Hours',
    hi: 'खुलने का समय',
  },
  locationContact: {
    en: 'Location & Contact',
    hi: 'स्थान और संपर्क',
  },
  directions: {
    en: 'Get Directions',
    hi: 'दिशा-निर्देश प्राप्त करें',
  },
  footerNotice: {
    en: 'Demonstration website using sample data for independent medical store evaluation.',
    hi: 'स्वतंत्र मेडिकल स्टोर मूल्यांकन के लिए नमूना डेटा का उपयोग करने वाली प्रदर्शन वेबसाइट।',
  },
  allCategories: {
    en: 'All',
    hi: 'सभी',
  },
  sortAZ: {
    en: 'Sort: A–Z',
    hi: 'क्रम: A–Z',
  },
  sortZA: {
    en: 'Sort: Z–A',
    hi: 'क्रम: Z–A',
  },
  sortPriceLow: {
    en: 'MRP: Low–High',
    hi: 'एमआरपी: कम–अधिक',
  },
  sortPriceHigh: {
    en: 'MRP: High–Low',
    hi: 'एमआरपी: अधिक–कम',
  },
  servicesHeading: {
    en: 'Why Choose OurPharma?',
    hi: 'अवरफर्मा क्यों चुनें?',
  },
  pharmacistHeading: {
    en: 'Meet Our Pharmacist',
    hi: 'हमारे फार्मासिस्ट से मिलें',
  },
  licencesHeading: {
    en: 'Drug Licence Details',
    hi: 'ड्रग लाइसेंस विवरण',
  },
  askWhatsApp: {
    en: 'Ask on WhatsApp',
    hi: 'व्हाट्सएप पर पूछें',
  },
  callPhone: {
    en: 'Call Store',
    hi: 'स्टोर पर कॉल करें',
  },
  taglineDefault: {
    en: 'Your neighbourhood pharmacy, always here for you.',
    hi: 'आपकी अपनी पड़ोस की फार्मेसी, हमेशा आपकी सेवा में।',
  },
  welcomeDefault: {
    en: 'Check medicine availability before you visit, explore everyday health categories, review our pharmacy information, and reach our counter in Lucknow.',
    hi: 'दुकान आने से पहले दवा की उपलब्धता जांचें, स्वास्थ्य श्रेणियों को देखें, फार्मेसी की जानकारी पढ़ें और लखनऊ में हमारे काउंटर से संपर्क करें।',
  },
  aboutHeadingDefault: {
    en: 'A calm, approachable neighbourhood pharmacy built around clear information',
    hi: 'स्पष्ट जानकारी के साथ बनी एक शांत और सुलभ पड़ोस की फार्मेसी',
  },
  aboutStoryDefault: {
    en: 'This demonstration website illustrates how an independent medical store in Lucknow can present its identity, medicine categories, availability list, pharmacist details, opening hours, and contact options online—without turning into a cluttered marketplace or ordering app.',
    hi: 'यह प्रदर्शन वेबसाइट दर्शाती है कि लखनऊ में एक स्वतंत्र मेडिकल स्टोर अपनी पहचान, दवा श्रेणियों, उपलब्धता सूची, फार्मासिस्ट विवरण, खुलने के समय और संपर्क विकल्पों को ऑनलाइन कैसे प्रस्तुत कर सकता है — बिना किसी जटिल मार्केटप्लेस या ऑर्डरिंग ऐप के।',
  },
};

const categoryTranslations: { [key: string]: { en: string; hi: string } } = {
  'Pain relief': { en: 'Pain relief', hi: 'दर्द निवारक' },
  'Cold and cough': { en: 'Cold and cough', hi: 'सर्दी और खांसी' },
  'Vitamins and supplements': { en: 'Vitamins and supplements', hi: 'विटामिन और सप्लीमेंट्स' },
  'Digestive health': { en: 'Digestive health', hi: 'पाचन स्वास्थ्य' },
  'First aid': { en: 'First aid', hi: 'प्राथमिक चिकित्सा' },
  'Personal care': { en: 'Personal care', hi: 'पर्सनल केयर' },
  'Healthcare essentials': { en: 'Healthcare essentials', hi: 'स्वास्थ्य देखभाल आवश्यक वस्तुएं' },
};

const medicineTranslations: { [key: string]: { name: { en: string; hi: string }; generic: { en: string; hi: string } } } = {
  'ReliefTab 650': {
    name: { en: 'ReliefTab 650', hi: 'रिलीफटैब 650' },
    generic: { en: 'Paracetamol 650 mg (Sample)', hi: 'पैरासिटामोल 650 मिलीग्राम (नमूना)' },
  },
  'CalmAche Plus': {
    name: { en: 'CalmAche Plus', hi: 'काल्मएच प्लस' },
    generic: { en: 'Ibuprofen 400 mg + Paracetamol 325 mg (Sample)', hi: 'इबुप्रोफेन 400 मिग्रा + पैरासिटामोल 325 मिग्रा (नमूना)' },
  },
  'FlexEase Gel 30g': {
    name: { en: 'FlexEase Gel 30g', hi: 'फ्लेक्सईज जेल 30ग्रा' },
    generic: { en: 'Diclofenac Diethylamine + Menthol Gel (Sample)', hi: 'डिक्लोफेनाक डायथिलामाइन + मेंथॉल जेल (नमूना)' },
  },
  'SootheBalm Strong': {
    name: { en: 'SootheBalm Strong', hi: 'सूथबाम स्ट्रॉन्ग' },
    generic: { en: 'Eucalyptus + Camphor + Wintergreen Oil (Sample)', hi: 'नीलगिरी + कपूर + विंटरग्रीन ऑयल (नमूना)' },
  },
  'ClearBreath Syrup 100ml': {
    name: { en: 'ClearBreath Syrup 100ml', hi: 'क्लियरब्रीथ सिरप 100मिमी' },
    generic: { en: 'Ambroxol + Guaifenesin + Levosalbutamol (Sample)', hi: 'एम्ब्रोक्सोल + गुआइफेनेसिन + लेవోसालबुटामोल (नमूना)' },
  },
  'NosoMist Saline Spray': {
    name: { en: 'NosoMist Saline Spray', hi: 'नोसोमिस्ट सेलाइन स्प्रे' },
    generic: { en: 'Isotonic Sodium Chloride 0.65% Nasal Spray (Sample)', hi: 'आसोटोनिक सोडियम क्लोराइड 0.65% नेसल स्प्रे (नमूना)' },
  },
  'HoneyMint Lozenges': {
    name: { en: 'HoneyMint Lozenges', hi: 'हनीमिंट लोजेंज' },
    generic: { en: 'Amylmetacresol + Dichlorobenzyl Alcohol (Sample)', hi: 'एमिलमेटाक्रेसोल + डिक्लोरोबेंज़िल अल्कोहल (नमूना)' },
  },
  'AllerQuiet 10': {
    name: { en: 'AllerQuiet 10', hi: 'एलर्जीक्वाइट 10' },
    generic: { en: 'Cetirizine Hydrochloride 10 mg (Sample)', hi: 'सिट्रीजीन हाइड्रोक्लोराइड 10 मिग्रा (नमूना)' },
  },
  'DailyVital D3 + Calcium': {
    name: { en: 'DailyVital D3 + Calcium', hi: 'डेलीविटल डी3 + कैल्शियम' },
    generic: { en: 'Calcium Carbonate 500 mg + Vitamin D3 (Sample)', hi: 'कैल्शियम कार्बोनेट 500 मिग्रा + विटामिन डी3 (नमूना)' },
  },
  'B-Core Forte': {
    name: { en: 'B-Core Forte', hi: 'बी-कोर फोर्ट' },
    generic: { en: 'Vitamin B-Complex + Vitamin C + Zinc (Sample)', hi: 'विटामिन बी-कॉम्प्लेक्स + विटामिन सी + जिंक (नमूना)' },
  },
  'ChewC 500': {
    name: { en: 'ChewC 500', hi: 'च्यूसी 500' },
    generic: { en: 'Ascorbic Acid 500 mg Chewable Tablets (Sample)', hi: 'एस्कॉर्बिक एसिड 500 मिग्रा च्यूएबल टैबलेट (नमूना)' },
  },
  'OmegaPure Softgels': {
    name: { en: 'OmegaPure Softgels', hi: 'ओमेगाप्योर सॉफ्टजेल' },
    generic: { en: 'Omega-3 Fatty Acids EPA/DHA 1000 mg (Sample)', hi: 'ओमेगा-3 फैटी एसिड ईपीए/डीएचए 1000 मिग्रा (नमूना)' },
  },
  'GastoShield-D': {
    name: { en: 'GastoShield-D', hi: 'गैस्ट्रोशील्ड-डी' },
    generic: { en: 'Pantoprazole 40 mg + Domperidone 30 mg (Sample)', hi: 'पैंटोप्राजोल 40 मिग्रा + डोमपेरिडोन 30 मिग्रा (नमूना)' },
  },
  'MintCalm Antacid Gel': {
    name: { en: 'MintCalm Antacid Gel', hi: 'मिंटकाल्म एंटासिड जेल' },
    generic: { en: 'Magnesium Hydroxide + Simethicone (Sample)', hi: 'मैग्नीशियम हाइड्रोक्साइड + सिमेथिकोन (नमूना)' },
  },
  'HydraSalt ORS Sachet': {
    name: { en: 'HydraSalt ORS Sachet', hi: 'हाइड्रासल्ट ओआरएस सैशट' },
    generic: { en: 'WHO Formula Oral Rehydration Salts 21.8g (Sample)', hi: 'डब्ल्यूएचओ फॉर्मूला ओरल रिहाइड्रेशन साल्ट्स 21.8ग्रा (नमूना)' },
  },
  'BioGut Probiotic': {
    name: { en: 'BioGut Probiotic', hi: 'बायोगट प्रोबायोटिक' },
    generic: { en: 'Lactobacillus & Saccharomyces Boulardii (Sample)', hi: 'लैक्टोबैसिलस और सैकरोमाइसेस بولार्डिआइ (नमूना)' },
  },
  'SafeGuard Antiseptic 100ml': {
    name: { en: 'SafeGuard Antiseptic 100ml', hi: 'सेफगार्ड एंटीसेप्टिक 100मिमी' },
    generic: { en: 'Povidone-Iodine 5% w/v Solution (Sample)', hi: 'पोविडोन-आयोडिन 5% डब्ल्यू/वी सॉल्यूशन (नमूना)' },
  },
  'FlexStrip Washproof Bandages': {
    name: { en: 'FlexStrip Washproof Bandages', hi: 'फ्लेक्सस्ट्रिप वॉशप्रूफ बैंडेज' },
    generic: { en: 'Assorted Sterile Adhesive Bandages — Pack of 20 (Sample)', hi: 'स्टराइल एडहेसिव बैंडेज — 20 का पैक (नमूना)' },
  },
  'SterileGauze Roll 10cm': {
    name: { en: 'SterileGauze Roll 10cm', hi: 'स्टराइल गॉज रोल 10सेमी' },
    generic: { en: 'Absorbent Cotton Gauze Bandage (Sample)', hi: 'अवशोषक कॉटन गॉज बैंडेज (नमूना)' },
  },
  'CoolBurn Soothing Cream': {
    name: { en: 'CoolBurn Soothing Cream', hi: 'कूलबर्न सूथिंग क्रीम' },
    generic: { en: 'Silver Sulfadiazine 1% Cream 15g (Sample)', hi: 'सिल्वर सल्फाडायजीन 1% क्रीम 15ग्रा (नमूना)' },
  },
  'GentleClean Hand Wash': {
    name: { en: 'GentleClean Hand Wash', hi: 'जेंटलकलीन हैंड वॉश' },
    generic: { en: 'Mild Antimicrobial Liquid Hand Wash 250ml (Sample)', hi: 'माइल्ड एंटीमाइक्रोबियल लिक्विड हैंड वॉश 250मिमी (नमूना)' },
  },
  'DermaSoft Barrier Lotion': {
    name: { en: 'DermaSoft Barrier Lotion', hi: 'डर्मसॉफ्ट बैरियर लोशन' },
    generic: { en: 'Fragrance-Free Ceramide Moisturiser 100ml (Sample)', hi: 'फ्रेगरेंस-फ्री सेरामाइड मॉइस्चराइज़र 100मिमी (नमूना)' },
  },
  'SunShield Daily SPF 50': {
    name: { en: 'SunShield Daily SPF 50', hi: 'सनशील्ड डेली एसपीएफ 50' },
    generic: { en: 'Broad-Spectrum Matte Sunscreen Gel 50g (Sample)', hi: 'ब्रॉड-स्पेक्ट्रम मैट सनस्क्रीन जेल 50ग्रा (नमूना)' },
  },
  'LipBalm Repair Stick': {
    name: { en: 'LipBalm Repair Stick', hi: 'लिपबाम रिपेयर स्टिक' },
    generic: { en: 'Petrolatum + Shea Butter Lip Care 4.5g (Sample)', hi: 'पेट्रोलेटम + शी बटर लिप केयर 4.5ग्रा (नमूना)' },
  },
  'ThermoSure Digital Thermometer': {
    name: { en: 'ThermoSure Digital Thermometer', hi: 'थर्मोस्योर डिजिटल थर्मामीटर' },
    generic: { en: 'Flexible-Tip Oral/Axillary Digital Thermometer (Sample)', hi: 'फ्लेक्सिबल-टिप डिजिटल थर्मामीटर (नमूना)' },
  },
  'PulseCheck Fingertip Oximeter': {
    name: { en: 'PulseCheck Fingertip Oximeter', hi: 'पल्सचेक फिंगरटिप ऑक्सीमीटर' },
    generic: { en: 'LED SpO2 & Pulse Rate Monitor (Sample)', hi: 'एलईडी एसपीओ2 और पल्स रेट मॉनिटर (नमूना)' },
  },
  'ComfortMask 3-Ply (Box of 50)': {
    name: { en: 'ComfortMask 3-Ply (Box of 50)', hi: 'कम्फर्टमास्क 3-प्लाई (50 का डिब्बा)' },
    generic: { en: 'Disposable Melt-Blown Face Masks (Sample)', hi: 'डिस्पोजेबल फेस मास्क (नमूना)' },
  },
  'VaporEase Steam Inhaler': {
    name: { en: 'VaporEase Steam Inhaler', hi: 'वेपरईज स्टीम इनहेलर' },
    generic: { en: 'Electric Facial & Nasal Steam Vaporizer (Sample)', hi: 'इलेक्ट्रिक फेशियल और नेसल स्टीम वेपोराइज़र (नमूना)' },
  },
};

const pharmacistTranslations: { [key: string]: { name: { en: string; hi: string }; qual: { en: string; hi: string } } } = {
  'Ananya Verma (Demo Profile)': {
    name: { en: 'Ananya Verma (Demo Profile)', hi: 'अनन्या वर्मा (डेमो प्रोफाइल)' },
    qual: { en: 'B.Pharm · Chief Pharmacist (Sample)', hi: 'बी.फार्मा · मुख्य फार्मासिस्ट (नमूना)' },
  },
  'Rohan Srivastava (Demo Profile)': {
    name: { en: 'Rohan Srivastava (Demo Profile)', hi: 'रोहन श्रीवास्तव (डेमो प्रोफाइल)' },
    qual: { en: 'D.Pharm · Dispensing Pharmacist (Sample)', hi: 'डी.फार्मा · डिस्पेंसिंग फार्मासिस्ट (नमूना)' },
  },
};

const servicesTranslations: Array<{ title: { en: string; hi: string }; desc: { en: string; hi: string } }> = [
  {
    title: {
      en: 'Prescription dispensing',
      hi: 'प्रिस्क्रिप्शन दवा वितरण',
    },
    desc: {
      en: 'Counter dispensing against valid prescriptions with clear dosage checks and labelling from our registered pharmacist.',
      hi: 'हमारे पंजीकृत फार्मासिस्ट द्वारा स्पष्ट खुराक जांच और लेबलिंग के साथ वैध नुस्खों के आधार पर काउंटर वितरण।',
    },
  },
  {
    title: {
      en: 'Availability check before you visit',
      hi: 'दुकान आने से पहले उपलब्धता जांचें',
    },
    desc: {
      en: 'Search our updated medicine list online so you can check likely availability before making a trip to the store.',
      hi: 'हमारी अपडेटेड दवा सूची ऑनलाइन खोजें ताकि आप स्टोर आने से पहले उपलब्धता जांच सकें।',
    },
  },
  {
    title: {
      en: 'Everyday wellness & first aid',
      hi: 'दैनिक स्वास्थ्य और प्राथमिक चिकित्सा',
    },
    desc: {
      en: 'Common OTC relief, vitamins, digestive aids, personal care items, and home first-aid essentials kept organized by aisle.',
      hi: 'सामान्य ओटीसी राहत, विटामिन, पाचक सहायक, व्यक्तिगत देखभाल वस्तुएं और घरेलू प्राथमिक चिकित्सा आवश्यक वस्तुएं।',
    },
  },
  {
    title: {
      en: 'Direct counter guidance',
      hi: 'प्रत्यक्ष काउंटर मार्गदर्शन',
    },
    desc: {
      en: 'Speak directly with our pharmacist on phone or WhatsApp during opening hours for basic product enquiries.',
      hi: 'बुनियादी उत्पाद पूछताछ के लिए खुलने के समय के दौरान फोन या व्हाट्सएप पर हमारे फार्मासिस्ट से सीधी बात करें।',
    },
  },
];

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  tCategory: (cat: string) => string;
  tMedicineName: (name: string) => string;
  tGeneric: (gen: string) => string;
  tPharmacistName: (name: string) => string;
  tPharmacistQual: (qual: string) => string;
  tServiceTitle: (title: string) => string;
  tServiceDesc: (desc: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return (localStorage.getItem('ourpharma_lang') as Lang) || 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem('ourpharma_lang', l);
    } catch {
      // ignore
    }
  };

  const t = (key: string): string => {
    if (uiTranslations[key]?.[lang]) {
      return uiTranslations[key][lang];
    }
    return uiTranslations[key]?.en || key;
  };

  const tCategory = (cat: string): string => {
    if (categoryTranslations[cat]?.[lang]) {
      return categoryTranslations[cat][lang];
    }
    return cat;
  };

  const tMedicineName = (name: string): string => {
    if (medicineTranslations[name]?.name?.[lang]) {
      return medicineTranslations[name].name[lang];
    }
    return name;
  };

  const tGeneric = (gen: string): string => {
    for (const key of Object.keys(medicineTranslations)) {
      const item = medicineTranslations[key];
      if (item.generic.en.toLowerCase() === gen.toLowerCase() || key.toLowerCase() === gen.toLowerCase()) {
        return item.generic[lang];
      }
    }
    return gen;
  };

  const tPharmacistName = (name: string): string => {
    if (pharmacistTranslations[name]?.name?.[lang]) {
      return pharmacistTranslations[name].name[lang];
    }
    return name;
  };

  const tPharmacistQual = (qual: string): string => {
    for (const key of Object.keys(pharmacistTranslations)) {
      const item = pharmacistTranslations[key];
      if (item.qual.en.toLowerCase() === qual.toLowerCase()) {
        return item.qual[lang];
      }
    }
    return qual;
  };

  const tServiceTitle = (title: string): string => {
    const found = servicesTranslations.find((s) => s.title.en.toLowerCase() === title.toLowerCase());
    if (found) return found.title[lang];
    return title;
  };

  const tServiceDesc = (desc: string): string => {
    const found = servicesTranslations.find((s) => s.desc.en.toLowerCase() === desc.toLowerCase());
    if (found) return found.desc[lang];
    return desc;
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t,
        tCategory,
        tMedicineName,
        tGeneric,
        tPharmacistName,
        tPharmacistQual,
        tServiceTitle,
        tServiceDesc,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
