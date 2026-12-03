// src/pages/products.jsx — Fully bilingual (EN + HI) with react-i18next + Supabase
// FIX: Removed all hardcoded product data (STATIC_FEATURED, STATIC_CATEGORIES).
//      All products — including Chandraprabha Vati Special — now come exclusively
//      from the `products` table and respect the `is_active` flag.
// Theme D2: PageHeader top, bordered paper cards, ink buttons, no entrance animations.

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart, Shield, Star, Leaf, CheckCircle,
  Search, X, Plus, Minus, MapPin,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useProducts } from '../hooks/useProducts';
import PageHeader from '../components/PageHeader';
import AnswerBox from '../components/AnswerBox';
import { getProductImageUrl } from '../lib/productStorage';
import { useJsonLd } from '../seo/useJsonLd';
import { productsJsonLd } from '../seo/schemas';

// ── Indian states list (kept in JS — not translated; official names are in EN) ──
const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman & Nicobar Islands','Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu','Delhi','Jammu & Kashmir','Ladakh',
  'Lakshadweep','Puducherry',
];

const EMPTY_ADDR = {
  full_name: '', mobile: '', pincode: '', flat: '',
  area: '', landmark: '', city: '', state: '',
};

const parseAddress = (raw) => {
  if (!raw) return EMPTY_ADDR;
  try { return { ...EMPTY_ADDR, ...JSON.parse(raw) }; }
  catch { return { ...EMPTY_ADDR, flat: raw }; }
};

// ── Build category map from DB rows ──────────────────────────
const buildCategoriesFromDB = (products) => {
  const map = {};
  products.forEach((p) => {
    const cat = p.category || 'General';
    if (!map[cat]) map[cat] = { title: cat, title_hi: p.category_hi || cat, products: [] };
    map[cat].products.push(p);
  });
  return Object.values(map);
};

// Stable DOM id for a category section (used by the jump-to-category pills)
const catAnchor = (title) => `cat-${String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

// ── Field + inputCls (outside component to prevent remount) ──
const Field = ({ label, id, required, children, hint, errors }) => (
  <div>
    <label htmlFor={`addr-${id}`} className="d2-label">
      {label}{required && <span className="text-red-600 ml-0.5">*</span>}
    </label>
    {children}
    {hint && !errors[id] && <p className="text-sm d2-muted mt-1">{hint}</p>}
    {errors[id] && <p className="text-sm text-red-700 font-semibold mt-1">{errors[id]}</p>}
  </div>
);

const inputCls = (k, errors) =>
  `d2-input ${errors[k] ? '!border-red-600 focus:!ring-red-200' : ''}`;

// ── Address Modal ─────────────────────────────────────────────
const AddressModal = ({ onSave, onClose, existingRaw }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState(parseAddress(existingRaw));
  const [errors, setErrors] = useState({});

  const set = (k, v) => {
    setForm(prev => ({ ...prev, [k]: v }));
    setErrors(prev => ({ ...prev, [k]: '' }));
  };

  const validate = () => {
    const e = {};
    const p = t('products');
    if (!form.full_name.trim())  e.full_name = p.validation.nameRequired;
    if (!form.mobile.trim())     e.mobile    = p.validation.mobileRequired;
    if (!/^\d{10}$/.test(form.mobile.trim())) e.mobile = p.validation.mobileInvalid;
    if (!form.pincode.trim())    e.pincode   = p.validation.pincodeRequired;
    if (!/^\d{6}$/.test(form.pincode.trim())) e.pincode = p.validation.pincodeInvalid;
    if (!form.flat.trim())       e.flat      = p.validation.flatRequired;
    if (!form.area.trim())       e.area      = p.validation.areaRequired;
    if (!form.city.trim())       e.city      = p.validation.cityRequired;
    if (!form.state)             e.state     = p.validation.stateRequired;
    return e;
  };

  const handleSave = () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    onSave(JSON.stringify(form));
  };

  const isEditing = !!existingRaw;
  const addr = t('products.address', { returnObjects: true });

  return (
    <AnimatePresence>
      <Motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-ink/60 flex items-center justify-center p-4"
        onClick={isEditing ? onClose : undefined}
      >
        <Motion.div
          initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.97, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          role="dialog" aria-modal="true" aria-labelledby="address-modal-title"
          className="bg-paper border-2 border-ink rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col"
        >
          <div className="flex items-center gap-3 px-5 sm:px-6 pt-5 pb-4 border-b-2 border-ink shrink-0">
            <div className="w-11 h-11 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <MapPin size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="address-modal-title" className="text-2xl text-ink leading-tight">
                {isEditing ? addr.modalEdit : addr.modalTitle}
              </h2>
              <p className="text-sm d2-muted">
                {isEditing ? addr.modalEditSubtitle : addr.modalSubtitle}
              </p>
            </div>
            {isEditing && (
              <button onClick={onClose} className="ml-auto w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border-2 border-ink text-ink hover:bg-haldi-light" aria-label={t('products.address.cancel')}>
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4 flex-1">
            <Field label={addr.country} id="country" required={false} hint={null} errors={errors}>
              <div id="addr-country" className="d2-input flex items-center bg-haldi-light/40 d2-muted">
                India
              </div>
            </Field>
            <Field label={addr.fullName} id="full_name" required hint={null} errors={errors}>
              <input id="addr-full_name" value={form.full_name} onChange={e => set('full_name', e.target.value)}
                placeholder="" className={inputCls('full_name', errors)} />
            </Field>
            <Field label={addr.mobile} id="mobile" required hint={addr.mobileHint} errors={errors}>
              <input id="addr-mobile" value={form.mobile} onChange={e => set('mobile', e.target.value)}
                placeholder="" maxLength={10} inputMode="numeric" className={inputCls('mobile', errors)} />
            </Field>
            <Field label={addr.pincode} id="pincode" required hint={null} errors={errors}>
              <input id="addr-pincode" value={form.pincode} onChange={e => set('pincode', e.target.value.replace(/\D/g, ''))}
                placeholder="" maxLength={6} inputMode="numeric" className={inputCls('pincode', errors)} />
            </Field>
            <Field label={addr.flat} id="flat" required hint={null} errors={errors}>
              <input id="addr-flat" value={form.flat} onChange={e => set('flat', e.target.value)}
                placeholder="" className={inputCls('flat', errors)} />
            </Field>
            <Field label={addr.area} id="area" required hint={null} errors={errors}>
              <input id="addr-area" value={form.area} onChange={e => set('area', e.target.value)}
                placeholder="" className={inputCls('area', errors)} />
            </Field>
            <Field label={addr.landmark} id="landmark" required={false} hint={null} errors={errors}>
              <input id="addr-landmark" value={form.landmark} onChange={e => set('landmark', e.target.value)}
                placeholder={addr.landmarkPlaceholder} className={inputCls('landmark', errors)} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={addr.city} id="city" required hint={null} errors={errors}>
                <input id="addr-city" value={form.city} onChange={e => set('city', e.target.value)}
                  placeholder="" className={inputCls('city', errors)} />
              </Field>
              <Field label={addr.state} id="state" required hint={null} errors={errors}>
                <select id="addr-state" value={form.state} onChange={e => set('state', e.target.value)}
                  className={inputCls('state', errors)}>
                  <option value="">{addr.stateDefault}</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="px-5 sm:px-6 pb-5 pt-4 border-t-2 border-ink shrink-0 flex flex-col-reverse sm:flex-row gap-3">
            {isEditing && (
              <button onClick={onClose} className="d2-btn-outline flex-1">
                {addr.cancel}
              </button>
            )}
            <button onClick={handleSave} className="d2-btn-dark flex-1">
              <MapPin size={16} aria-hidden="true" />
              {isEditing ? addr.updateBtn : addr.saveBtn}
            </button>
          </div>
        </Motion.div>
      </Motion.div>
    </AnimatePresence>
  );
};

// ── Main Component ────────────────────────────────────────────
const ProductPage = () => {
  const { t, i18n } = useTranslation();
  const isHindi = i18n.language === 'hi';

  const { addToCart, updateQty, cart } = useCart();
  const { products: dbProducts, loading } = useProducts();
  const [searchQuery, setSearchQuery] = useState('');
  // SEO: products with INR price and stock as structured data
  useJsonLd('products', productsJsonLd(dbProducts, (pr) => getProductImageUrl(pr.image_url)));

  // Resolve bilingual field from a product row
  const field = (product, key) => {
    const hiKey = `${key}_hi`;
    if (isHindi && product[hiKey]) return product[hiKey];
    return product[key] ?? '';
  };

  // ── Featured product: first DB product with category === 'Featured'
  //    (or the one named 'Chandraprabha Vati Special' if no explicit Featured category).
  //    Falls back to null — never uses hardcoded data.
  const featuredProduct = dbProducts.find(p =>
    p.category === 'Featured' || p.name === 'Chandraprabha Vati Special'
  ) || null;

  // All non-featured products, grouped into categories
  const nonFeaturedProducts = dbProducts.filter(p => p !== featuredProduct);
  const rawCategories = buildCategoriesFromDB(nonFeaturedProducts);

  const getQty = (id) => { const item = cart.find((c) => c.id === id); return item ? item.qty : 0; };

  // Anyone can add to the cart; login is only asked for at checkout (see Cart.jsx).
  const handleAddToCart = (product) => addToCart(product);

  const Stepper = ({ qty, id, product }) => (
    <div className="flex items-center justify-between w-full rounded-xl border-2 border-ink bg-white text-ink">
      <button
        onClick={() => updateQty(id, qty - 1)}
        aria-label={t('cart.item.decreaseQty')}
        className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-l-[10px] hover:bg-haldi-light transition-colors">
        <Minus size={18} strokeWidth={3} aria-hidden="true" />
      </button>
      <span className="font-display text-xl" aria-live="polite">{qty}</span>
      <button
        onClick={() => addToCart(product)}
        aria-label={t('cart.item.increaseQty')}
        className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-r-[10px] hover:bg-haldi-light transition-colors">
        <Plus size={18} strokeWidth={3} aria-hidden="true" />
      </button>
    </div>
  );

  // Search across EN and HI fields simultaneously so search works in either language
  const matchesSearch = (p, catTitle, catTitleHi) => {
    const q = searchQuery.toLowerCase();
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.name_hi || '').toLowerCase().includes(q) ||
      (p.headline || '').toLowerCase().includes(q) ||
      (p.headline_hi || '').toLowerCase().includes(q) ||
      (p.description || p.desc || '').toLowerCase().includes(q) ||
      (p.description_hi || '').toLowerCase().includes(q) ||
      (catTitle || '').toLowerCase().includes(q) ||
      (catTitleHi || '').toLowerCase().includes(q)
    );
  };

  const filteredCategories = rawCategories
    .map((cat) => ({
      ...cat,
      products: cat.products.filter((p) => matchesSearch(p, cat.title, cat.title_hi)),
    }))
    .filter((cat) => cat.products.length > 0);

  const featuredMatchesSearch =
    !featuredProduct
      ? false
      : searchQuery === '' || matchesSearch(featuredProduct, 'Featured', 'विशेष');

  const p = t('products', { returnObjects: true });

  const AddButton = ({ product, label }) => (
    <button
      onClick={() => handleAddToCart(product)}
      aria-label={label}
      className="d2-btn-dark w-full !px-2 !py-2.5 !text-sm md:!px-6 md:!py-3.5 md:!text-base"
    >
      <ShoppingCart size={18} aria-hidden="true" />
      {p.card.addToCart}
    </button>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">

      <PageHeader title={p.hero.heading} subtitle={p.hero.subheading}>

        <div className="relative w-full max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5C564B] pointer-events-none" size={20} aria-hidden="true" />
          <input
            type="text"
            placeholder={p.hero.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={p.hero.searchPlaceholder}
            className="d2-input !min-h-[52px] !pl-12 !pr-12 !border-ink"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label={p.hero.clearSearch}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-ink hover:bg-haldi-light transition-colors">
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Jump-to-category pills (only useful with more than one category) */}
        {!loading && filteredCategories.length > 1 && (
          <nav aria-label={p.hero.heading} className="flex flex-wrap gap-2">
            {filteredCategories.map((cat) => (
              <a
                key={cat.title}
                href={`#${catAnchor(cat.title)}`}
                className="inline-flex items-center min-h-[44px] px-4 rounded-full border-2 border-ink text-ink font-bold text-sm hover:bg-ink hover:text-white focus-visible:bg-ink focus-visible:text-white transition-colors"
              >
                {isHindi && cat.title_hi ? cat.title_hi : cat.title}
              </a>
            ))}
          </nav>
        )}
      </PageHeader>
      <AnswerBox prefix="products" />

      <main className="d2-x d2-section">

        {/* ── Featured Product ── Only rendered when DB returns a featured product AND it's active */}
        {!loading && featuredProduct && featuredMatchesSearch && (() => {
          const featuredImgUrl = getProductImageUrl(featuredProduct.image_url);
          return (
            <article className="d2-card overflow-hidden flex flex-col md:flex-row mb-8 md:mb-16">
              {/* ── Text content ── */}
              <div className="flex-1 p-4 sm:p-8 md:p-10 min-w-0">
                <div className="flex flex-wrap gap-2 mb-3 md:mb-5">
                  <span className="d2-badge">
                    <Shield size={14} aria-hidden="true" /> {p.badges.natural}
                  </span>
                  <span className="inline-flex items-center gap-1.5 border-2 border-ink text-ink text-sm font-bold px-3 py-1 rounded-md bg-haldi-light">
                    <Star size={14} aria-hidden="true" /> {p.badges.topRated}
                  </span>
                </div>
                <h2 className="text-ink text-[1.7rem] md:text-5xl leading-tight mb-1 md:mb-2">
                  {field(featuredProduct, 'name')}
                </h2>
                <p className="text-base md:text-xl font-bold mb-2 md:mb-4 text-emerald-700 leading-snug">
                  {field(featuredProduct, 'headline')}
                </p>
                <p className="d2-lead mb-4 md:mb-6 text-sm md:text-lg">
                  {field(featuredProduct, 'description')}
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 mb-4 md:mb-7">
                  <li className="flex items-start gap-2.5 p-2.5 md:p-4 rounded-lg bg-white border-2 border-ink/15">
                    <CheckCircle size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm md:text-base leading-snug">
                      <strong>{p.featured.benefit1Title}</strong> {p.featured.benefit1Desc}
                    </p>
                  </li>
                  <li className="flex items-start gap-2.5 p-2.5 md:p-4 rounded-lg bg-white border-2 border-ink/15">
                    <CheckCircle size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm md:text-base leading-snug">
                      <strong>{p.featured.benefit2Title}</strong> {p.featured.benefit2Desc}
                    </p>
                  </li>
                </ul>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-4">
                  <div className="w-full sm:w-auto sm:min-w-[260px]">
                    {getQty(featuredProduct.id) > 0 ? (
                      <Stepper qty={getQty(featuredProduct.id)} id={featuredProduct.id} product={featuredProduct} />
                    ) : (
                      <AddButton product={featuredProduct} label={p.card.addToCart} />
                    )}
                  </div>
                  <p className="text-sm font-bold d2-muted">
                    {p.featured.dosageLabel}
                  </p>
                </div>
              </div>

              {/* ── Image panel (product photo on white) ── */}
              {featuredImgUrl ? (
                <div className="order-first md:order-none w-full h-44 md:w-[40%] md:h-auto bg-white border-b-2 md:border-b-0 md:border-l-2 border-ink shrink-0 flex items-center justify-center p-3 md:p-6">
                  <img
                    src={featuredImgUrl}
                    alt={field(featuredProduct, 'name')}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="hidden md:flex w-[40%] shrink-0 items-center justify-center bg-haldi-light border-l-2 border-ink">
                  <Leaf size={96} className="text-emerald-700/30" aria-hidden="true" />
                </div>
              )}
            </article>
          );
        })()}

        {/* ── Loading ── */}
        {loading && (
          <div className="py-16" role="status">
            <p className="text-lg font-bold d2-muted animate-pulse">{p.loading}</p>
          </div>
        )}

        {/* ── Category Grids ── */}
        {!loading && (
          <div className="space-y-8 md:space-y-16">
            {filteredCategories.length > 0 ? (
              filteredCategories.map((cat) => {
                const catTitle = isHindi && cat.title_hi ? cat.title_hi : cat.title;
                return (
                  <section key={cat.title} id={catAnchor(cat.title)} className="scroll-mt-28">
                    <h2 className="text-ink text-[1.5rem] md:text-4xl leading-tight pb-2 md:pb-3 mb-4 md:mb-6 border-b-2 border-ink">
                      {catTitle}
                    </h2>
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-5">
                      {cat.products.map((product) => {
                        const imgUrl = getProductImageUrl(product.image_url);
                        return (
                          <article
                            key={product.id}
                            className="d2-card overflow-hidden flex flex-col"
                          >
                            {/* Product image on white */}
                            {imgUrl && (
                              <div className="w-full h-28 md:h-48 bg-white border-b-2 border-ink p-2 md:p-4">
                                <img
                                  src={imgUrl}
                                  alt={field(product, 'name')}
                                  loading="lazy"
                                  className="w-full h-full object-contain"
                                  onError={e => { e.target.parentElement.style.display = 'none'; }}
                                />
                              </div>
                            )}
                            <div className="flex flex-col flex-1 p-3 md:p-5">
                              <h3 className="font-bold text-[15px] md:text-xl text-ink leading-snug mb-1">
                                {field(product, 'name')}
                              </h3>
                              {field(product, 'headline') && (
                                <p className="text-[11px] md:text-sm font-bold uppercase tracking-wide text-emerald-700 leading-snug mb-1.5 md:mb-3 line-clamp-2">
                                  {field(product, 'headline')}
                                </p>
                              )}
                              <p className="text-xs md:text-base d2-muted leading-relaxed mb-3 md:mb-4 line-clamp-2 md:line-clamp-none">
                                {field(product, 'description')}
                              </p>
                              <div className="mt-auto">
                                {product.price != null && (
                                  <p className="font-display text-xl md:text-3xl text-ink mb-2 md:mb-4">
                                    ₹{Number(product.price).toLocaleString('en-IN')}
                                  </p>
                                )}
                                {getQty(product.id) > 0 ? (
                                  <Stepper qty={getQty(product.id)} id={product.id} product={product} />
                                ) : (
                                  <AddButton
                                    product={product}
                                    label={`${p.card.addToCart}: ${field(product, 'name')}`}
                                  />
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            ) : (
              !featuredProduct ? (
                /* No products in DB at all */
                <div className="py-14 px-5 rounded-xl border-2 border-dashed border-ink/40 bg-white">
                  <p className="text-lg font-bold d2-muted">
                    {searchQuery
                      ? t('products.empty.noResults', { query: searchQuery })
                      : (p.empty?.noProducts || 'No products available yet.')}
                  </p>
                </div>
              ) : searchQuery ? (
                /* Typed a search term that matched nothing in categories (but may have matched featured) */
                <div className="py-14 px-5 rounded-xl border-2 border-dashed border-ink/40 bg-white">
                  <p className="text-lg font-bold d2-muted">
                    {t('products.empty.noResults', { query: searchQuery })}
                  </p>
                </div>
              ) : null
            )}
          </div>
        )}
      </main>

      <footer className="d2-x py-8 border-t-2 border-ink text-sm font-bold d2-muted">
        {p.footer}
      </footer>

    </div>
  );
};

export default ProductPage;
