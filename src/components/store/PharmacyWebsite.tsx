import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Pause,
  Phone,
  Play,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import type {
  AvailabilityStatus,
  InventoryItem,
  Licence,
  Pharmacist,
  PharmacyService,
  PharmacyType,
  StoreProfile,
} from '@/src/types/pharma';
import { DEFAULT_SECTIONS_VISIBLE } from '@/src/types/pharma';
import { SITE_CONFIG } from '@/src/config/siteConfig';
import { getPublicStoreData } from '@/src/lib/firestoreApi';
import { DEMO_SERVICES_SEED, getDemoPublicBundle } from '@/src/data/demoStoreData';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import {
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
  daysUntilDateString,
  formatCurrencyINR,
  formatDate,
  formatDateTime,
  formatTime12,
  getInventoryFreshness,
  getPharmacyOpenStatus,
  sanitizeHref,
} from '@/src/lib/utils';
import { BrandMark } from '@/src/components/common/BrandMark';
import { PageLoader } from '@/src/components/common/Skeletons';
import {
  CategoryIllustration,
  EmptyMedicineIllustration,
  PharmacistIllustration,
} from '@/src/components/common/PharmacyIllustrations';
import { LazyBlenderStage } from '@/src/components/three/LazyBlenderStage';

const PAGE_SIZE = 12;

const CORE_CATEGORIES = [
  { name: 'Pain relief', note: 'Headache, fever & muscle care' },
  { name: 'Cold and cough', note: 'Syrups, sprays & lozenges' },
  { name: 'Vitamins and supplements', note: 'Daily nutrition & minerals' },
  { name: 'Digestive health', note: 'Antacids, ORS & probiotics' },
  { name: 'First aid', note: 'Antiseptics, gauze & bandages' },
  { name: 'Personal care', note: 'Skin, lip & daily hygiene' },
  { name: 'Healthcare essentials', note: 'Thermometers & home monitors' },
];

type SortKey = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

interface Props {
  onAdminLogin: () => void;
  previewBundle?: {
    profile: StoreProfile;
    licences: Licence[];
    pharmacists: Pharmacist[];
    inventory: InventoryItem[];
  };
  onExitPreview?: () => void;
}

export function PharmacyWebsite({ onAdminLogin, previewBundle, onExitPreview }: Props) {
  const [profile, setProfile] = useState<StoreProfile | null>(previewBundle?.profile ?? null);
  const [licences, setLicences] = useState<Licence[]>(previewBundle?.licences ?? []);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>(previewBundle?.pharmacists ?? []);
  const [inventory, setInventory] = useState<InventoryItem[]>(previewBundle?.inventory ?? []);
  const [isFallbackDemo, setIsFallbackDemo] = useState(false);
  const [demoMode, setDemoMode] = useState<PharmacyType>('retail');
  const [loading, setLoading] = useState(!previewBundle);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Scroll & navigation state
  const [scrolled, setScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  // Interactive 3D hero state
  const [heroPreset, setHeroPreset] = useState<'counter' | 'bottle' | 'cross'>('counter');
  const [heroPaused, setHeroPaused] = useState(false);

  // Interactive medicine directory state
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<'all' | AvailabilityStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('name-asc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedMedicine, setSelectedMedicine] = useState<InventoryItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (previewBundle) {
      setProfile(previewBundle.profile);
      setLicences(previewBundle.licences);
      setPharmacists(previewBundle.pharmacists);
      setInventory(previewBundle.inventory);
      setIsFallbackDemo(false);
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getPublicStoreData();
        if (!active) return;

        if (data.isUnpublished || !data.profile) {
          const demo = getDemoPublicBundle('retail');
          setProfile(demo.profile);
          setLicences(demo.licences);
          setPharmacists(demo.pharmacists);
          setInventory(demo.inventory);
          setIsFallbackDemo(true);
          if (data.isOffline) {
            setError(
              data.connectionError ||
                'Unable to reach Firebase Cloud Firestore right now'
            );
          }
          document.title = `${demo.profile.name} — Demonstration Website`;
        } else {
          setProfile(data.profile);
          setLicences(data.licences);
          setPharmacists(data.pharmacists);
          setInventory(data.inventory);
          setIsFallbackDemo(false);
          document.title = data.profile.name || SITE_CONFIG.defaultStoreName;
        }
      } catch (err) {
        if (!active) return;
        setError(getReadableErrorMessage(err));
        const demo = getDemoPublicBundle('retail');
        setProfile(demo.profile);
        setLicences(demo.licences);
        setPharmacists(demo.pharmacists);
        setInventory(demo.inventory);
        setIsFallbackDemo(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [previewBundle, reloadTick]);

  // Compact header & back-to-top listener (passive for smooth scrolling)
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setShowBackToTop(y > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy for active navigation highlight
  useEffect(() => {
    if (loading || typeof IntersectionObserver === 'undefined') return;
    const sectionIds = ['home', 'medicines', 'pharmacist', 'about', 'licences', 'contact'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, profile]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [deferredSearchQuery, selectedCategory, selectedStatus, sortBy]);

  const handleToggleFallbackMode = (mode: PharmacyType) => {
    setDemoMode(mode);
    if (isFallbackDemo) {
      const demo = getDemoPublicBundle(mode);
      setProfile(demo.profile);
      setLicences(demo.licences);
      setPharmacists(demo.pharmacists);
      setInventory(demo.inventory);
    }
  };

  const handleJumpToCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    const el = document.getElementById('medicines');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard restriction inside sandbox
    }
  };

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of inventory) {
      if (item.category) map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [inventory]);

  const filterCategories = useMemo(() => {
    const list = Array.from(categoryCounts.keys()).sort((a, b) => a.localeCompare(b));
    return ['All', ...list];
  }, [categoryCounts]);

  const filteredInventory = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const list = inventory.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedStatus !== 'all' && item.availability !== selectedStatus) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.manufacturer ?? '').toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'price-asc') return (a.mrp ?? Number.MAX_SAFE_INTEGER) - (b.mrp ?? Number.MAX_SAFE_INTEGER);
      if (sortBy === 'price-desc') return (b.mrp ?? -1) - (a.mrp ?? -1);
      return a.name.localeCompare(b.name);
    });
  }, [inventory, deferredSearchQuery, selectedCategory, selectedStatus, sortBy]);

  const visibleInventory = useMemo(
    () => filteredInventory.slice(0, visibleCount),
    [filteredInventory, visibleCount]
  );

  const storeName = profile?.name?.trim() || SITE_CONFIG.defaultStoreName;
  const primary = profile?.brandPrimaryColor || SITE_CONFIG.colors.primary;
  const accent = profile?.brandAccentColor || SITE_CONFIG.colors.fresh;
  const isHospital = (profile?.pharmacyType ?? SITE_CONFIG.defaultPharmacyType) === 'hospital';
  const showDemoLabel = Boolean(profile?.isDemo || isFallbackDemo || SITE_CONFIG.isDemoMode);
  const sections = { ...DEFAULT_SECTIONS_VISIBLE, ...(profile?.sectionsVisible ?? {}) };
  const services: PharmacyService[] =
    profile?.services && profile.services.length > 0
      ? profile.services
      : showDemoLabel
      ? DEMO_SERVICES_SEED
      : [];

  if (loading) return <PageLoader label="Loading pharmacy details…" />;

  const openStatus = profile?.openingHours ? getPharmacyOpenStatus(profile.openingHours) : null;
  const freshness = getInventoryFreshness(
    profile?.lastInventoryUpdatedAt,
    profile?.inventoryUpdateIntervalDays || 7
  );
  const fullAddress = profile
    ? [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ')
    : '';
  const whatsappDigits = profile?.whatsapp ? profile.whatsapp.replace(/[^0-9]/g, '') : '';
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : '';
  const directionsUrl =
    profile?.mapsUrl && sanitizeHref(profile.mapsUrl) !== '#'
      ? profile.mapsUrl
      : fullAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${storeName} ${fullAddress}`)}`
      : '';
  const todayKey = (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const)[new Date().getDay()];

  const navLinks = [
    { href: '#home', id: 'home', label: 'Home' },
    sections.about ? { href: '#about', id: 'about', label: 'About' } : null,
    sections.inventory ? { href: '#medicines', id: 'medicines', label: 'Medicines' } : null,
    sections.licences ? { href: '#licences', id: 'licences', label: 'Pharmacy Information' } : null,
    sections.pharmacist ? { href: '#pharmacist', id: 'pharmacist', label: 'Our Pharmacist' } : null,
    sections.contact ? { href: '#contact', id: 'contact', label: 'Contact' } : null,
  ].filter(Boolean) as Array<{ href: string; id: string; label: string }>;

  return (
    <div className="min-h-screen bg-[#FDF2E4] text-[#172B24] flex flex-col">
      {/* Subtle, unmistakably clear Demonstration Banner */}
      {showDemoLabel && !previewBundle && (
        <div className="bg-[#114B38] text-[#FDF2E4] text-[11px] font-semibold tracking-wide py-2 px-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>DEMONSTRATION WEBSITE — SAMPLE DATA</span>
          {isFallbackDemo && (
            <button
              type="button"
              onClick={() => handleToggleFallbackMode(demoMode === 'retail' ? 'hospital' : 'retail')}
              className="underline text-[#F8BC4A] hover:text-white transition-colors cursor-pointer"
            >
              Switch to {demoMode === 'retail' ? 'Hospital Mode' : 'Retail Mode'} demo
            </button>
          )}
        </div>
      )}

      {previewBundle && onExitPreview && (
        <div className="bg-[#F8BC4A] text-[#172B24] text-xs font-bold py-2 px-4 flex flex-wrap items-center justify-center gap-3">
          <span>Preview Mode — showing your saved Firebase records before closing preview.</span>
          <button type="button" onClick={onExitPreview} className="underline cursor-pointer">
            Return to Dashboard
          </button>
        </div>
      )}

      {/* Sticky Navigation Bar — compact on scroll + active section indicator */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-200 ${
          scrolled
            ? 'bg-[#FDF2E4]/95 backdrop-blur-md border-[#114B38]/14 shadow-[0_6px_24px_rgba(17,75,56,0.06)]'
            : 'bg-[#FDF2E4] border-[#114B38]/10'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-5 sm:px-6 flex items-center justify-between gap-4 transition-[height] duration-200 ${
            scrolled ? 'h-14' : 'h-16'
          }`}
        >
          <a href="#home" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            {profile?.logoUrl ? (
              <img
                src={profile.logoUrl}
                alt={`${storeName} logo`}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-cover border border-[#114B38]/10"
              />
            ) : (
              <BrandMark className="w-7 h-7" color={primary} accent={accent} />
            )}
            <span className="font-display text-xl font-bold tracking-tight" style={{ color: primary }}>
              {storeName}
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-semibold text-[#114B38]/75"
          >
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#114B38] after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#8DBD42] after:origin-left after:transition-transform ${
                    isActive ? 'text-[#114B38] font-bold after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#medicines"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs sm:text-sm font-bold hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
              style={{ backgroundColor: primary }}
            >
              View Medicines
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[#114B38]/15 text-[#114B38] cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="lg:hidden overflow-hidden bg-[#FDF2E4] border-t border-[#114B38]/10 px-6 py-4 flex flex-col gap-1.5"
            >
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-sm py-2 px-3 rounded-lg transition-colors ${
                      isActive ? 'bg-white font-bold text-[#114B38]' : 'font-semibold text-[#114B38]/80 hover:bg-white/60'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <a
                href="#medicines"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center gap-2 mt-2 px-4 py-2.5 rounded-lg text-white text-sm font-bold"
                style={{ backgroundColor: primary }}
              >
                View Medicines
              </a>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-6 pt-5">
            <div className="rounded-xl border border-[#F8BC4A] bg-[#F8BC4A]/18 p-3.5 text-sm text-[#5E3C00] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A00]" />
                <span>
                  {error}. Showing local sample demonstration data — changes are not saved to Firestore until reconnected.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                className="px-3.5 py-1.5 rounded-lg bg-[#114B38] text-white text-xs font-bold hover:bg-[#0B3527] cursor-pointer whitespace-nowrap"
              >
                Retry Connection
              </button>
            </div>
          </div>
        )}

        {/* HERO SECTION — Editorial Asymmetric Composition + Interactive 3D Hero */}
        <section id="home" className="scroll-mt-20 max-w-7xl mx-auto px-6 pt-10 pb-14 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-[#4A6058] mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{profile?.city ? `${profile.city}, ${profile.state}` : 'Uttar Pradesh'}</span>
                <span aria-hidden="true">·</span>
                <span>{isHospital ? 'Hospital Pharmacy' : 'Retail Pharmacy'}</span>
                {openStatus && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={openStatus.isOpen ? 'text-[#114B38] font-bold' : 'text-[#8F2D1D] font-bold'}>
                      {openStatus.label}
                    </span>
                  </>
                )}
              </p>

              <h1
                className="font-display font-bold tracking-tight leading-[1.03] mb-5"
                style={{ fontSize: 'clamp(2.55rem, 4.9vw, 4.25rem)', color: primary, textWrap: 'balance' }}
              >
                {profile?.tagline?.trim() || 'Your neighbourhood pharmacy, always here for you.'}
              </h1>

              <p className="text-base sm:text-lg text-[#4A6058] leading-relaxed max-w-xl mb-8">
                {profile?.welcomeMessage?.trim() ||
                  'Check medicine availability before you visit, browse everyday care categories, review pharmacy information, and reach our counter.'}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#medicines"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-white text-sm font-bold hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
                  style={{ backgroundColor: primary }}
                >
                  View Medicines
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-[#114B38]/18 text-sm font-bold hover:border-[#114B38]/40 transition-colors whitespace-nowrap shrink-0"
                  style={{ color: primary }}
                >
                  Contact Pharmacy
                </a>
              </div>

              <div className="mt-10 pt-6 border-t border-[#114B38]/12 grid grid-cols-3 gap-4 max-w-md">
                <div>
                  <p className="font-display text-2xl font-bold text-[#114B38] tabular-nums">{inventory.length}</p>
                  <p className="text-xs text-[#4A6058]">Sample items</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#114B38] tabular-nums">7</p>
                  <p className="text-xs text-[#4A6058]">Care categories</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#114B38] tabular-nums">
                    {openStatus?.detail ? openStatus.detail.replace('Until ', '') : 'Daily'}
                  </p>
                  <p className="text-xs text-[#4A6058]">
                    {openStatus?.isOpen ? 'Open today' : 'Counter hours'}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Distinctive Interactive Blender-Style 3D Hero Stage */}
            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col rounded-3xl overflow-hidden border border-[#114B38]/12 bg-[#F5E8D4]"
            >
              <div className="relative h-[340px] sm:h-[400px] lg:h-[430px] w-full">
                <LazyBlenderStage
                  scene="hero"
                  primary={primary}
                  accent={accent}
                  storeName={storeName}
                  bgHex="#F5E8D4"
                  preset={heroPreset}
                  paused={heroPaused}
                  eager
                  ariaLabel={`Interactive 3D pharmacy counter model for ${storeName}`}
                />
              </div>
              <div className="bg-white border-t border-[#114B38]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(
                    [
                      ['counter', 'Overview'],
                      ['bottle', 'Bottle'],
                      ['cross', 'Rx Emblem'],
                    ] as const
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHeroPreset(preset)}
                      className={`relative px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        heroPreset === preset ? 'text-[#114B38]' : 'text-[#4A6058] hover:text-[#114B38]'
                      }`}
                    >
                      {heroPreset === preset && (
                        <motion.span
                          layoutId="heroPresetChip"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 bg-[#FDF2E4] rounded-lg"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-xs text-[#4A6058]">
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <RotateCw className="w-3 h-3" />
                    Drag to spin
                  </span>
                  <button
                    type="button"
                    onClick={() => setHeroPaused((p) => !p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#114B38]/15 text-[#114B38] font-bold hover:bg-[#FDF2E4] cursor-pointer"
                  >
                    {heroPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    {heroPaused ? 'Play' : 'Pause'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION A — PHARMACY CATEGORIES (Illustrated 3D-style category tiles) */}
        {sections.inventory && (
          <section id="categories" className="scroll-mt-20 bg-white border-y border-[#114B38]/10 py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-sm font-bold text-[#6F992E] mb-1">Everyday Essentials</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: primary }}>
                    Browse by Category
                  </h2>
                </div>
                <p className="text-sm text-[#4A6058] max-w-md">
                  Select a category below to filter the demonstration medicine directory.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                {CORE_CATEGORIES.map((cat, idx) => {
                  const count = categoryCounts.get(cat.name) ?? 0;
                  const active = selectedCategory === cat.name;
                  return (
                    <motion.button
                      key={cat.name}
                      type="button"
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: idx * 0.04 }}
                      whileHover={{ y: -4 }}
                      onClick={() => handleJumpToCategory(cat.name)}
                      className={`group text-left rounded-2xl p-5 sm:p-6 border transition-colors cursor-pointer flex flex-col justify-between ${
                        idx === 0 ? 'md:col-span-2 bg-[#FDF2E4]' : 'bg-[#FDF2E4]/55'
                      } ${
                        active
                          ? 'border-[#114B38] bg-[#FDF2E4]'
                          : 'border-[#114B38]/10 hover:border-[#114B38]/35'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <CategoryIllustration
                          category={cat.name}
                          className={`${idx === 0 ? 'w-20 h-20' : 'w-14 h-14'} transition-transform duration-300 group-hover:scale-105`}
                        />
                        <span className="font-mono text-xs font-medium text-[#4A6058] tabular-nums">
                          {count} items
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#114B38]">
                          {cat.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4A6058] mt-1">{cat.note}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SECTION B — INTERACTIVE MEDICINE DIRECTORY */}
        {sections.inventory && (
          <section id="medicines" className="scroll-mt-20 max-w-7xl mx-auto px-6 py-16 lg:py-22">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-sm font-bold text-[#6F992E] mb-1">Medicine Availability</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: primary }}>
                  Medicine Directory
                </h2>
                <p className="text-sm text-[#4A6058] mt-1">
                  {showDemoLabel
                    ? 'Demonstration inventory — sample entries only, not actual purchasable stock.'
                    : 'Search by brand name, generic salt, or manufacturer before visiting the counter.'}
                </p>
              </div>
              <p className="text-xs font-semibold text-[#4A6058] tabular-nums">
                Updated: {formatDateTime(profile?.lastInventoryUpdatedAt)}
              </p>
            </div>

            {inventory.length > 0 && freshness.isStale && (
              <div className="mb-6 rounded-2xl border border-[#F8BC4A] bg-[#F8BC4A]/22 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#8A5A00] shrink-0 mt-0.5" />
                <div className="text-sm text-[#5E3C00]">
                  <p className="font-bold">Availability information may be outdated</p>
                  <p className="mt-0.5">
                    {freshness.daysOld === null
                      ? 'The pharmacy has not yet confirmed a recent stock review.'
                      : `Last reviewed ${freshness.daysOld} days ago.`}{' '}
                    Please confirm availability with the pharmacy before visiting.
                  </p>
                </div>
              </div>
            )}

            {/* Filter & Search Toolbar */}
            <div className="bg-white border border-[#114B38]/12 rounded-2xl p-4 sm:p-5 mb-6 space-y-4">
              <div className="flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#4A6058] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search brand, generic salt, category, or manufacturer…"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#114B38]/15 focus:outline-none focus:border-[#114B38] bg-[#FDF2E4]/35"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#FDF2E4] rounded-xl">
                    {(
                      [
                        ['all', 'All'],
                        ['available', 'Available'],
                        ['unavailable', 'Unavailable'],
                        ['unverified', 'Pending'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedStatus(val)}
                        className={`relative px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          selectedStatus === val ? 'text-[#114B38]' : 'text-[#4A6058] hover:text-[#114B38]'
                        }`}
                      >
                        {selectedStatus === val && (
                          <motion.span
                            layoutId="dirStatusTab"
                            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                            className="absolute inset-0 bg-white rounded-lg shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    ))}
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    aria-label="Sort medicines"
                    className="px-3 py-2 text-xs font-bold rounded-xl border border-[#114B38]/15 bg-white text-[#114B38] focus:outline-none cursor-pointer"
                  >
                    <option value="name-asc">Sort: A–Z</option>
                    <option value="name-desc">Sort: Z–A</option>
                    <option value="price-asc">MRP: Low–High</option>
                    <option value="price-desc">MRP: High–Low</option>
                  </select>

                  <div className="inline-flex items-center gap-1 p-1 bg-[#FDF2E4] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        viewMode === 'cards' ? 'bg-white text-[#114B38]' : 'text-[#4A6058]'
                      }`}
                      aria-label="Card view"
                      title="Card view"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        viewMode === 'table' ? 'bg-white text-[#114B38]' : 'text-[#4A6058]'
                      }`}
                      aria-label="Table view"
                      title="Table view"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-[#114B38]/8 pb-1">
                {filterCategories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#114B38] text-white'
                          : 'text-[#4A6058] hover:text-[#114B38] hover:bg-[#FDF2E4]'
                      }`}
                    >
                      {cat}
                      {cat === 'All' ? ` (${inventory.length})` : ` (${categoryCounts.get(cat) ?? 0})`}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredInventory.length === 0 ? (
              <div className="bg-white border border-[#114B38]/12 rounded-2xl p-10 text-center">
                <EmptyMedicineIllustration className="w-24 h-24 mx-auto mb-2" />
                <p className="font-display text-xl font-bold text-[#114B38]">
                  No matching medicines found
                </p>
                <p className="text-sm text-[#4A6058] mt-1 max-w-md mx-auto">
                  Try searching another generic salt, clearing your status filter, or browsing all categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setSelectedStatus('all');
                  }}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#114B38] text-white text-xs font-bold cursor-pointer"
                >
                  Show all medicines
                </button>
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleInventory.map((item) => {
                  const effStatus: AvailabilityStatus = freshness.isStale ? 'unverified' : item.availability;
                  const statusLabel =
                    effStatus === 'available'
                      ? 'Available'
                      : effStatus === 'unavailable'
                      ? 'Unavailable'
                      : 'Pending check';
                  const statusTone =
                    effStatus === 'available'
                      ? 'text-[#114B38]'
                      : effStatus === 'unavailable'
                      ? 'text-[#8F2D1D]'
                      : 'text-[#8A5A00]';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedMedicine(item)}
                      className="text-left bg-white border border-[#114B38]/12 hover:border-[#114B38]/35 hover:-translate-y-0.5 rounded-2xl p-5 flex flex-col justify-between transition-all duration-150 cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2 text-xs">
                          <span className="font-semibold text-[#4A6058] truncate">{item.category}</span>
                          <span className={`font-bold whitespace-nowrap ${statusTone}`}>{statusLabel}</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#114B38] leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#4A6058] mt-1 line-clamp-2">
                          {item.genericName || '—'}
                        </p>
                        {item.manufacturer && (
                          <p className="text-[11px] text-[#4A6058]/85 mt-2">{item.manufacturer}</p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#114B38]/8 flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#114B38] tabular-nums">
                          {item.mrp !== undefined ? `MRP ${formatCurrencyINR(item.mrp)}` : 'Price on request'}
                        </span>
                        <span className="text-[#4A6058] tabular-nums">
                          {formatDate(item.updatedAt ?? profile?.lastInventoryUpdatedAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-[#114B38]/12 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-[#FDF2E4] border-b border-[#114B38]/10 text-xs font-bold text-[#114B38]">
                      <tr>
                        <th className="py-3.5 px-4">Medicine</th>
                        <th className="py-3.5 px-4">Generic / Salt</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Manufacturer</th>
                        {isHospital && (
                          <>
                            <th className="py-3.5 px-4 text-right">PTR</th>
                            <th className="py-3.5 px-4 text-right">PTC</th>
                          </>
                        )}
                        <th className="py-3.5 px-4 text-right">MRP</th>
                        <th className="py-3.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#114B38]/8">
                      {visibleInventory.map((item) => {
                        const effStatus: AvailabilityStatus = freshness.isStale ? 'unverified' : item.availability;
                        const label =
                          effStatus === 'available'
                            ? 'Available'
                            : effStatus === 'unavailable'
                            ? 'Unavailable'
                            : 'Pending check';
                        const cls =
                          effStatus === 'available'
                            ? 'text-[#114B38] font-bold'
                            : effStatus === 'unavailable'
                            ? 'text-[#8F2D1D] font-semibold'
                            : 'text-[#8A5A00] font-semibold';
                        return (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedMedicine(item)}
                            className="hover:bg-[#FDF2E4]/45 transition-colors cursor-pointer"
                          >
                            <td className="py-3.5 px-4 font-bold text-[#114B38] whitespace-nowrap">{item.name}</td>
                            <td className="py-3.5 px-4 text-[#4A6058] max-w-xs truncate">{item.genericName || '—'}</td>
                            <td className="py-3.5 px-4 text-xs text-[#4A6058] whitespace-nowrap">{item.category}</td>
                            <td className="py-3.5 px-4 text-xs text-[#4A6058] whitespace-nowrap">{item.manufacturer || '—'}</td>
                            {isHospital && (
                              <>
                                <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{formatCurrencyINR(item.ptr)}</td>
                                <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{formatCurrencyINR(item.ptc)}</td>
                              </>
                            )}
                            <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">{formatCurrencyINR(item.mrp)}</td>
                            <td className={`py-3.5 px-4 text-right text-xs whitespace-nowrap ${cls}`}>{label}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-[#4A6058] tabular-nums">
                Showing {visibleInventory.length} of {filteredInventory.length} matching medicines
                {filteredInventory.length !== inventory.length ? ` (${inventory.length} total)` : ''}
              </p>

              {filteredInventory.length > PAGE_SIZE && (
                <div className="flex items-center gap-2">
                  {visibleCount < filteredInventory.length ? (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="px-4 py-2 rounded-xl bg-white border border-[#114B38]/20 text-xs font-bold text-[#114B38] hover:border-[#114B38]/45 transition-colors cursor-pointer"
                    >
                      Show {Math.min(PAGE_SIZE, filteredInventory.length - visibleCount)} more
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(PAGE_SIZE)}
                      className="px-4 py-2 rounded-xl bg-white border border-[#114B38]/20 text-xs font-bold text-[#114B38] hover:border-[#114B38]/45 transition-colors cursor-pointer"
                    >
                      Show less
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION C — WHY CHOOSE OUR PHARMACY (Configured services from Firebase) */}
        {services.length > 0 && (
          <section className="bg-[#114B38] text-[#FDF2E4] py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-5">
                  <p className="text-sm font-bold text-[#F8BC4A] mb-2">Pharmacy Services</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
                    Why Choose {storeName}?
                  </h2>
                  <p className="text-sm sm:text-base text-[#FDF2E4]/80 mt-4 leading-relaxed max-w-md">
                    Every service shown here is configured directly from the pharmacy owner&apos;s dashboard—keeping information grounded, practical, and easy to update.
                  </p>
                </div>
                <div className="lg:col-span-7 divide-y divide-[#FDF2E4]/15 border-t border-[#FDF2E4]/15">
                  {services.map((svc, idx) => (
                    <div key={`${svc.title}-${idx}`} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline">
                      <span className="font-mono text-xs font-medium text-[#8DBD42] sm:col-span-2 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <div className="sm:col-span-10">
                        <h3 className="font-display text-xl font-bold text-white">{svc.title}</h3>
                        <p className="text-sm text-[#FDF2E4]/80 mt-1 leading-relaxed">{svc.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION D — MEET OUR PHARMACIST (Non-photographic illustrated avatars) */}
        {sections.pharmacist && (
          <section id="pharmacist" className="scroll-mt-20 max-w-7xl mx-auto px-6 py-16 lg:py-22">
            <div className="mb-10">
              <p className="text-sm font-bold text-[#6F992E] mb-1">Dispensing Team</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: primary }}>
                Meet Our Pharmacist
              </h2>
              <p className="text-sm text-[#4A6058] mt-1">
                {showDemoLabel
                  ? 'Fictional demonstration profiles using custom non-photographic illustrations.'
                  : 'Verified registered pharmacists supervising dispensing at our premises.'}
              </p>
            </div>

            {pharmacists.length === 0 ? (
              <div className="bg-white border border-[#114B38]/12 rounded-2xl p-8 text-center text-sm text-[#4A6058]">
                Registered pharmacist details will appear here once verified and published.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pharmacists.map((ph, idx) => {
                  const copied = copiedId === ph.id;
                  return (
                    <motion.div
                      key={ph.id}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.35, delay: idx * 0.06 }}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-6 bg-white border border-[#114B38]/12 rounded-3xl p-6 sm:p-7"
                    >
                      {ph.photoUrl ? (
                        <img
                          src={ph.photoUrl}
                          alt={ph.fullName}
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-[#114B38]/10"
                        />
                      ) : (
                        <PharmacistIllustration variant={idx} className="w-24 h-24 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-xl font-bold text-[#114B38]">{ph.fullName}</h3>
                        {ph.qualification && (
                          <p className="text-sm text-[#4A6058] mt-0.5">{ph.qualification}</p>
                        )}
                        <div className="mt-3 pt-3 border-t border-[#114B38]/10 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#114B38] tabular-nums">
                            {ph.registrationNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(ph.id, ph.registrationNumber)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A6058] hover:text-[#114B38] cursor-pointer"
                          >
                            {copied ? <Check className="w-3.5 h-3.5 text-[#114B38]" /> : <Copy className="w-3.5 h-3.5" />}
                            {copied ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        {ph.registrationCouncil && (
                          <p className="text-xs text-[#4A6058] mt-1">{ph.registrationCouncil}</p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION E — ABOUT & PHARMACY INFORMATION (3D Mortar & Pestle + DEMO Licences) */}
        {(sections.about || sections.licences) && (
          <section id="about" className="scroll-mt-20 bg-white border-y border-[#114B38]/10 py-16 lg:py-22">
            <div className="max-w-7xl mx-auto px-6 space-y-16">
              {sections.about && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                  <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#114B38]/10 bg-[#F5E8D4] h-[300px] sm:h-[340px]">
                    <LazyBlenderStage
                      scene="mortar"
                      primary={primary}
                      accent={accent}
                      bgHex="#F5E8D4"
                      ariaLabel="Interactive 3D ceramic mortar and pestle pharmacy illustration"
                    />
                  </div>
                  <div className="lg:col-span-7">
                    <p className="text-sm font-bold text-[#6F992E] mb-2">About {storeName}</p>
                    <h2
                      className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4"
                      style={{ color: primary, textWrap: 'balance' }}
                    >
                      {profile?.aboutHeading?.trim() || 'Clear pharmacy details, honestly presented'}
                    </h2>
                    <p className="text-base text-[#4A6058] leading-relaxed max-w-2xl">
                      {profile?.aboutStory?.trim() ||
                        'This website helps independent medical stores share opening hours, medicine availability, pharmacist details, and contact options cleanly online.'}
                    </p>
                  </div>
                </div>
              )}

              {sections.licences && (
                <div id="licences" className="scroll-mt-24 pt-12 border-t border-[#114B38]/10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                    <div>
                      <p className="text-sm font-bold text-[#6F992E] mb-1">Pharmacy Information</p>
                      <h2 className="font-display text-3xl font-bold tracking-tight" style={{ color: primary }}>
                        Drug Licence Details
                      </h2>
                      <p className="text-sm text-[#4A6058] mt-1">
                        {showDemoLabel
                          ? 'Visible DEMO ONLY placeholders — this demonstration website does not claim a genuine government licence.'
                          : 'Registered premises details and active drug licence numbers approved for public display.'}
                      </p>
                    </div>
                    <p className="text-xs font-semibold text-[#4A6058] tabular-nums">
                      Last verified: {formatDate(profile?.lastVerifiedAt)}
                    </p>
                  </div>

                  {licences.length === 0 ? (
                    <div className="rounded-2xl border border-[#114B38]/10 bg-[#FDF2E4]/40 p-8 text-center text-sm text-[#4A6058]">
                      <FileText className="w-7 h-7 mx-auto mb-2 text-[#114B38]/40" />
                      Licence details will appear here once published.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {licences.map((lic) => {
                        const daysLeft = daysUntilDateString(lic.validUntil);
                        const expiringSoon = daysLeft !== null && daysLeft <= 30 && daysLeft >= 0;
                        const expired = daysLeft !== null && daysLeft < 0;
                        const copied = copiedId === lic.id;
                        return (
                          <div key={lic.id} className="bg-[#FDF2E4]/50 border border-[#114B38]/12 rounded-2xl p-6">
                            <div className="flex items-center justify-between gap-3 text-xs mb-2">
                              <span className="font-semibold text-[#4A6058]">{lic.licenceType}</span>
                              <span
                                className={`font-bold whitespace-nowrap ${
                                  showDemoLabel
                                    ? 'text-[#8A5A00]'
                                    : expired
                                    ? 'text-[#8F2D1D]'
                                    : expiringSoon
                                    ? 'text-[#9A6300]'
                                    : 'text-[#114B38]'
                                }`}
                              >
                                {showDemoLabel
                                  ? 'DEMO ONLY'
                                  : expired
                                  ? 'Renewal overdue'
                                  : expiringSoon
                                  ? `${daysLeft}d left`
                                  : 'Valid'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-mono text-base sm:text-lg font-semibold text-[#114B38] tabular-nums break-all">
                                {lic.licenceNumber}
                              </p>
                              <button
                                type="button"
                                onClick={() => void handleCopyText(lic.id, lic.licenceNumber)}
                                className="p-1.5 rounded-lg text-[#4A6058] hover:text-[#114B38] hover:bg-white cursor-pointer"
                                aria-label="Copy licence placeholder"
                              >
                                {copied ? <Check className="w-4 h-4 text-[#114B38]" /> : <Copy className="w-4 h-4" />}
                              </button>
                            </div>
                            <p className="text-sm text-[#4A6058] mt-2">
                              Holder: <span className="font-semibold text-[#172B24]">{lic.holderName}</span>
                            </p>
                            {lic.premisesAddress && (
                              <p className="text-xs text-[#4A6058] mt-1">{lic.premisesAddress}</p>
                            )}
                            <div className="mt-4 pt-3 border-t border-[#114B38]/10 flex flex-wrap justify-between gap-2 text-xs text-[#4A6058] tabular-nums">
                              <span>Issued {lic.issuedDate || '—'}</span>
                              <span>Valid until {lic.validUntil || '—'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* CONDITIONAL HOSPITAL WING (rendered only when pharmacyType === 'hospital') */}
        {isHospital && sections.hospital && (
          <section id="hospital" className="scroll-mt-20 max-w-7xl mx-auto px-6 py-16">
            <div className="bg-white border border-[#114B38]/12 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 bg-[#E7EFEA] h-[300px] sm:h-[340px]">
                <LazyBlenderStage
                  scene="hospital"
                  primary={primary}
                  accent={accent}
                  bgHex="#E7EFEA"
                  ariaLabel="Interactive 3D medical kit and clinical glass vials"
                />
              </div>
              <div className="lg:col-span-6 p-8 sm:p-10">
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6F992E] mb-2">
                  <Building2 className="w-4 h-4" />
                  Hospital Pharmacy Mode
                </p>
                <h2 className="font-display text-3xl font-bold text-[#114B38] mb-3">
                  {profile?.hospitalDepartment || 'Institutional Supply & Pricing'}
                </h2>
                <p className="text-sm text-[#4A6058] leading-relaxed mb-6">
                  {profile?.hospitalNotes ||
                    'Manufacturer, PTR, PTC, and MRP columns are enabled in the medicine directory above.'}
                </p>
                <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#114B38]/10 text-xs">
                  <div>
                    <p className="font-mono font-bold text-[#114B38]">PTR</p>
                    <p className="text-[#4A6058] mt-0.5">Price to Retailer</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#114B38]">PTC</p>
                    <p className="text-[#4A6058] mt-0.5">Price to Consumer</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#114B38]">MRP</p>
                    <p className="text-[#4A6058] mt-0.5">Maximum Retail Price</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION F — VISIT US (Opening Hours, Address, Contact & 3D Counter QR Standee) */}
        {sections.contact && (
          <section id="contact" className="scroll-mt-20 max-w-7xl mx-auto px-6 py-16 lg:py-22">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-4 bg-white border border-[#114B38]/12 rounded-3xl p-7 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-bold text-[#6F992E] mb-1">Visit Us</p>
                  <h2 className="font-display text-3xl font-bold mb-3" style={{ color: primary }}>
                    Location &amp; Contact
                  </h2>
                  <p className="text-sm text-[#4A6058] mb-6 leading-relaxed">
                    {showDemoLabel
                      ? 'Fictional demo contact details displayed for presentation.'
                      : 'Reach our counter directly during opening hours.'}
                  </p>
                  <div className="space-y-4 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: primary }} />
                      <span>{fullAddress || 'Address not yet published.'}</span>
                    </div>
                    {profile?.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 shrink-0" style={{ color: primary }} />
                        <a href={`tel:${profile.phone}`} className="font-bold hover:underline tabular-nums">
                          {profile.phone}
                          {showDemoLabel && <span className="text-xs font-normal text-[#4A6058] ml-1">(Demo)</span>}
                        </a>
                      </div>
                    )}
                    {profile?.contactEmail && (
                      <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 shrink-0" style={{ color: primary }} />
                        <a href={`mailto:${profile.contactEmail}`} className="hover:underline break-all">
                          {profile.contactEmail}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 mt-8 pt-6 border-t border-[#114B38]/10">
                  {directionsUrl && (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-92"
                      style={{ backgroundColor: primary }}
                    >
                      <Navigation className="w-4 h-4" />
                      Directions
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                  )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#114B38]/20 text-sm font-bold text-[#114B38] hover:bg-[#FDF2E4]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-4 bg-white border border-[#114B38]/12 rounded-3xl p-7">
                <div className="flex items-center gap-2 mb-5">
                  <Clock className="w-4 h-4" style={{ color: primary }} />
                  <h3 className="font-display text-2xl font-bold text-[#114B38]">Opening Hours</h3>
                </div>
                <div className="divide-y divide-[#114B38]/8 text-sm">
                  {WEEKDAY_ORDER.map((day) => {
                    const entry = profile?.openingHours?.[day];
                    const isToday = day === todayKey;
                    return (
                      <div key={day} className="flex items-center justify-between py-2.5">
                        <span className={isToday ? 'font-bold text-[#114B38]' : 'font-medium text-[#172B24]'}>
                          {WEEKDAY_LABELS[day]}
                          {isToday && <span className="text-xs font-bold text-[#6F992E] ml-1.5">Today</span>}
                        </span>
                        <span className="font-mono text-xs text-[#4A6058] tabular-nums">
                          {!entry || entry.closed
                            ? 'Closed'
                            : `${formatTime12(entry.open)} – ${formatTime12(entry.close)}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-3xl overflow-hidden border border-[#114B38]/12 bg-[#F5E8D4] flex flex-col">
                <div className="h-[260px] lg:flex-1 w-full">
                  <LazyBlenderStage
                    scene="qr"
                    primary={primary}
                    accent={accent}
                    storeName={storeName}
                    bgHex="#F5E8D4"
                    ariaLabel={`Interactive 3D billing counter QR standee for ${storeName}`}
                  />
                </div>
                <div className="bg-white border-t border-[#114B38]/10 px-6 py-4">
                  <p className="font-display text-base font-bold text-[#114B38]">Billing Counter QR</p>
                  <p className="text-xs text-[#4A6058] mt-0.5">
                    Generate and download print-ready A5 standees from the admin dashboard.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* SECTION G — FOOTER */}
      <footer className="bg-white border-t border-[#114B38]/10">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-6 h-6" color={primary} accent={accent} />
              <span className="font-display text-lg font-bold" style={{ color: primary }}>
                {storeName}
              </span>
              <span className="text-xs text-[#4A6058]">
                · {profile?.city || 'Lucknow'}, {profile?.state || 'Uttar Pradesh'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#4A6058]">
              {navLinks.map((l) => (
                <a key={l.href} href={l.href} className="hover:text-[#114B38] transition-colors">
                  {l.label}
                </a>
              ))}
              <button
                type="button"
                onClick={onAdminLogin}
                className="text-[#114B38] hover:underline cursor-pointer"
              >
                Owner Login
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#114B38]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4A6058]">
            <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <p>
              {showDemoLabel
                ? 'Demonstration website using fictional sample data, placeholder licences, and sample medicine availability only.'
                : 'Stock quantities and batch numbers are not published online. Confirm prescription availability directly with the store.'}
            </p>
          </div>
        </div>
      </footer>

      {/* Medicine Detail Slide-Over Drawer */}
      <AnimatePresence>
        {selectedMedicine && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMedicine(null)}
              className="flex-1 bg-[#0B3527]/35"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="w-full max-w-md bg-white h-full border-l border-[#114B38]/12 flex flex-col justify-between p-6 sm:p-8 overflow-y-auto"
              role="dialog"
              aria-label={`Details for ${selectedMedicine.name}`}
            >
              <div>
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#114B38]/10">
                  <div>
                    <p className="text-xs font-bold text-[#6F992E]">{selectedMedicine.category}</p>
                    <h3 className="font-display text-2xl font-bold text-[#114B38] mt-1">
                      {selectedMedicine.name}
                    </h3>
                    {selectedMedicine.brandName && (
                      <p className="text-xs text-[#4A6058] mt-0.5">Brand: {selectedMedicine.brandName}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMedicine(null)}
                    className="p-2 rounded-lg border border-[#114B38]/15 text-[#114B38] hover:bg-[#FDF2E4] cursor-pointer"
                    aria-label="Close medicine details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <dl className="divide-y divide-[#114B38]/8 mt-4 text-sm">
                  <div className="py-3.5">
                    <dt className="text-xs font-semibold text-[#4A6058]">Generic / Salt Composition</dt>
                    <dd className="font-bold text-[#172B24] mt-1">{selectedMedicine.genericName || '—'}</dd>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-xs font-semibold text-[#4A6058]">Manufacturer</dt>
                    <dd className="font-semibold text-[#172B24]">{selectedMedicine.manufacturer || '—'}</dd>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-xs font-semibold text-[#4A6058]">Availability</dt>
                    <dd
                      className={`font-bold ${
                        freshness.isStale || selectedMedicine.availability === 'unverified'
                          ? 'text-[#8A5A00]'
                          : selectedMedicine.availability === 'available'
                          ? 'text-[#114B38]'
                          : 'text-[#8F2D1D]'
                      }`}
                    >
                      {freshness.isStale
                        ? 'Confirm with counter'
                        : selectedMedicine.availability === 'available'
                        ? 'Available'
                        : selectedMedicine.availability === 'unavailable'
                        ? 'Unavailable'
                        : 'Pending check'}
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-xs font-semibold text-[#4A6058]">Indicative MRP</dt>
                    <dd className="font-mono font-bold text-[#114B38] tabular-nums">
                      {selectedMedicine.mrp !== undefined ? formatCurrencyINR(selectedMedicine.mrp) : '—'}
                    </dd>
                  </div>
                  {isHospital && (
                    <div className="py-3.5 grid grid-cols-2 gap-4 text-xs bg-[#FDF2E4]/65 rounded-xl px-4 my-2">
                      <div>
                        <p className="text-[#4A6058]">PTR</p>
                        <p className="font-mono font-bold text-[#114B38] tabular-nums mt-0.5">
                          {formatCurrencyINR(selectedMedicine.ptr)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#4A6058]">PTC</p>
                        <p className="font-mono font-bold text-[#114B38] tabular-nums mt-0.5">
                          {formatCurrencyINR(selectedMedicine.ptc)}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="py-3.5">
                    <dt className="text-xs font-semibold text-[#4A6058]">Notice</dt>
                    <dd className="text-xs text-[#4A6058] mt-1 leading-relaxed">
                      {showDemoLabel
                        ? 'This is a fictional sample medicine entry for demonstration purposes only — not real stock or purchasing availability.'
                        : 'No online checkout is offered. Visit or call the pharmacy to confirm stock and present a valid prescription where required.'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="pt-6 border-t border-[#114B38]/10 flex flex-col gap-2.5">
                {whatsappDigits && (
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                      `Hello ${storeName}, is ${selectedMedicine.name} currently available?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white text-sm font-bold hover:opacity-92"
                    style={{ backgroundColor: primary }}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Ask on WhatsApp
                  </a>
                )}
                {profile?.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#114B38]/20 text-sm font-bold text-[#114B38] hover:bg-[#FDF2E4]"
                  >
                    <Phone className="w-4 h-4" />
                    Call {profile.phone}
                  </a>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Back to Top Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="fixed bottom-5 right-5 z-30 w-11 h-11 rounded-full bg-[#114B38] text-white border border-white/20 shadow-[0_8px_20px_rgba(17,75,56,0.28)] flex items-center justify-center hover:bg-[#0B3527] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
