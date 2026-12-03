// src/pages/Cart.jsx — Fully bilingual (EN + HI) with react-i18next
// Theme D2: PageHeader top, bordered paper cards, d2 inputs/buttons.

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart, Trash2, Plus, Minus, Leaf, ArrowLeft,
  MapPin, User, Phone, X, CheckCircle,
  Banknote, Smartphone, ChevronLeft, Package, Loader2,
  AlertCircle, ArrowRight,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { sendAdminOrderAlert } from "../lib/whatsapp";
import PageHeader from "../components/PageHeader";
import AuthModal from "../components/AuthModal";

// ── helpers ───────────────────────────────────────────────────
const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman & Nicobar Islands','Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu','Delhi','Jammu & Kashmir','Ladakh',
  'Lakshadweep','Puducherry',
];

const EMPTY_ADDR = { full_name: '', mobile: '', pincode: '', flat: '', area: '', landmark: '', city: '', state: '' };

const parseAddress = (raw) => {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return { flat: raw }; }
};

const inputCls = (k, errors) =>
  `d2-input ${errors[k] ? '!border-red-600 focus:!ring-red-200' : ''}`;

// ── Checkout Popup ────────────────────────────────────────────
const CheckoutPopup = ({ cart, cartTotal, onClose, onSuccess }) => {
  const { t, i18n } = useTranslation();
  const co = t('cart.checkout', { returnObjects: true });
  const isHindi = i18n.language === 'hi';

  const { deliveryAddress, saveAddress } = useCart();
  const { user } = useAuth();

  const [step, setStep] = useState(deliveryAddress ? 'payment' : 'address');
  const [addr, setAddr] = useState(() => parseAddress(deliveryAddress) || { ...EMPTY_ADDR });
  const [addrErrors, setAddrErrors] = useState({});
  const [payMethod, setPayMethod] = useState('cod');
  const [placing, setPlacing] = useState(false);

  const setField = (k, v) => { setAddr(p => ({ ...p, [k]: v })); setAddrErrors(p => ({ ...p, [k]: '' })); };

  const validateAddr = () => {
    const v = co.validation;
    const e = {};
    if (!addr.full_name.trim()) e.full_name = v.nameRequired;
    if (!/^\d{10}$/.test(addr.mobile.trim())) e.mobile = v.mobileInvalid;
    if (!/^\d{6}$/.test(addr.pincode.trim())) e.pincode = v.pincodeInvalid;
    if (!addr.flat.trim()) e.flat = v.flatRequired;
    if (!addr.area.trim()) e.area = v.areaRequired;
    if (!addr.city.trim()) e.city = v.cityRequired;
    if (!addr.state) e.state = v.stateRequired;
    return e;
  };

  const handleAddrContinue = async () => {
    const e = validateAddr();
    if (Object.keys(e).length) { setAddrErrors(e); return; }
    await saveAddress(JSON.stringify(addr));
    setStep('payment');
  };

  const handlePlaceOrder = async () => {
    if (!user) return; // orders require a logged-in user (RLS: auth.uid() = user_id)
    setPlacing(true);
    setStep('processing');

    const items = cart.map(({ id, name, price, qty }) => ({ id, name, price: price || 0, qty }));

    // One insert only. (A retry without the address used to create duplicate or
    // address-less orders when the first insert had actually succeeded.)
    const { data: order, error } = await supabase.from('orders').insert([{
      user_id: user.id,
      items,
      total: cartTotal || 0,          // the server recomputes the total from `products`
      status: 'pending',
      delivery_address: JSON.stringify(addr),
      payment_method: payMethod,
      payment_info: payMethod === 'upi' ? 'UPI via WhatsApp QR' : 'Cash on Delivery',
    }]).select('id').single();

    if (error || !order) {
      alert(isHindi ? 'ऑर्डर नहीं हो पाया। कृपया दोबारा कोशिश करें या क्लिनिक पर फ़ोन करें।' : 'Your order could not be placed. Please try again or call the clinic.');
      console.error('Order insert failed:', error?.message);
      setPlacing(false);
      setStep('payment');
      return;
    }

    setPlacing(false);

    // The server builds the clinic's alert from the saved order (real id + recomputed total).
    sendAdminOrderAlert({ orderId: order.id });

    await onSuccess();
    setStep('success');
  };

  const totalItems = cart.reduce((s, i) => s + i.qty, 0);
  const af = co.addressFields;

  // Item count string
  const itemCountStr = totalItems === 1
    ? co.itemCount.replace('{{count}}', totalItems)
    : co.itemCountPlural.replace('{{count}}', totalItems);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-ink/60 flex items-center justify-center p-3 sm:p-4"
    >
      <motion.div
        initial={{ scale: 0.97, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.97, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 280 }}
        onClick={e => e.stopPropagation()}
        className="bg-paper border-2 border-ink rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={co.title[step] || ''}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b-2 border-ink shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {step === 'payment' && (
              <button onClick={() => setStep('address')} className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-ink hover:bg-haldi-light" aria-label={co.backToAddress}>
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-2xl text-ink leading-tight">
                {co.title[step]}
              </h2>
              {(step === 'address' || step === 'payment') && (
                <p className="text-sm d2-muted">
                  {co.stepLabel.replace('{{step}}', step === 'address' ? '1' : '2')} ·{' '}
                  <span className="text-emerald-700 font-bold">{itemCountStr}</span>
                </p>
              )}
            </div>
          </div>
          {step !== 'processing' && (
            <button onClick={onClose} className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg border-2 border-ink text-ink hover:bg-haldi-light transition-colors" aria-label={co.close}>
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* ── STEP 1: Address ── */}
        {step === 'address' && (
          <>
            <div className="overflow-y-auto flex-1 px-5 sm:px-6 py-5 space-y-4">
              <div>
                <p className="d2-label">{co.country}</p>
                <div className="d2-input flex items-center bg-haldi-light/40 d2-muted">{isHindi ? 'भारत' : 'India'}</div>
              </div>

              {[
                { k: 'full_name', label: af.fullName,  placeholder: '' },
                { k: 'mobile',   label: af.mobile,    placeholder: '' },
                { k: 'pincode',  label: af.pincode,   placeholder: '' },
                { k: 'flat',     label: af.flat,      placeholder: '' },
                { k: 'area',     label: af.area,      placeholder: '' },
                { k: 'landmark', label: af.landmark,  placeholder: '', req: false },
              ].map(({ k, label, placeholder, req = true }) => (
                <div key={k}>
                  <label htmlFor={`co-${k}`} className="d2-label">
                    {label}{req && <span className="text-red-600 ml-0.5">*</span>}
                  </label>
                  <input
                    id={`co-${k}`}
                    value={addr[k]}
                    onChange={e => setField(k, k === 'pincode' ? e.target.value.replace(/\D/g, '') : e.target.value)}
                    maxLength={k === 'mobile' ? 10 : k === 'pincode' ? 6 : undefined}
                    inputMode={k === 'mobile' || k === 'pincode' ? 'numeric' : undefined}
                    placeholder={placeholder}
                    className={inputCls(k, addrErrors)}
                  />
                  {addrErrors[k] && <p className="text-sm font-semibold text-red-700 mt-1" role="alert">{addrErrors[k]}</p>}
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="co-city" className="d2-label">
                    {af.city}<span className="text-red-600 ml-0.5">*</span>
                  </label>
                  <input id="co-city" value={addr.city} onChange={e => setField('city', e.target.value)} className={inputCls('city', addrErrors)} />
                  {addrErrors.city && <p className="text-sm font-semibold text-red-700 mt-1" role="alert">{addrErrors.city}</p>}
                </div>
                <div>
                  <label htmlFor="co-state" className="d2-label">
                    {af.state}<span className="text-red-600 ml-0.5">*</span>
                  </label>
                  <select id="co-state" value={addr.state} onChange={e => setField('state', e.target.value)} className={inputCls('state', addrErrors)}>
                    <option value="">{af.stateDefault}</option>
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {addrErrors.state && <p className="text-sm font-semibold text-red-700 mt-1" role="alert">{addrErrors.state}</p>}
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 pt-4 border-t-2 border-ink shrink-0">
              <button onClick={handleAddrContinue} className="d2-btn-dark w-full">
                {co.continueBtn} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </>
        )}

        {/* ── STEP 2: Payment ── */}
        {step === 'payment' && (
          <>
            <div className="overflow-y-auto flex-1 px-5 sm:px-6 py-5 space-y-5">
              {/* Address summary */}
              <div className="bg-white border-2 border-ink/15 rounded-xl p-4">
                <p className="d2-kicker mb-2 flex items-center gap-1.5">
                  <MapPin size={14} aria-hidden="true" /> {co.deliveredTo}
                </p>
                <p className="text-base font-bold text-ink">{addr.full_name}</p>
                <p className="text-sm d2-muted mt-0.5">{addr.mobile}</p>
                <p className="text-sm d2-muted mt-0.5 leading-snug">
                  {[addr.flat, addr.area, addr.landmark, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                </p>
                <button onClick={() => setStep('address')} className="min-h-[44px] text-sm text-emerald-700 font-bold underline underline-offset-2 hover:text-emerald-900">
                  {co.changeAddress}
                </button>
              </div>

              {/* Items summary */}
              <div>
                <p className="d2-kicker mb-3">{co.orderItems}</p>
                <div className="space-y-2">
                  {cart.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-4 text-base">
                      <span className="text-ink min-w-0 truncate">
                        {item.name} <span className="d2-muted">×{item.qty}</span>
                      </span>
                      <span className="font-bold text-ink shrink-0">
                        {item.price ? `₹${(item.price * item.qty).toLocaleString('en-IN')}` : '—'}
                      </span>
                    </div>
                  ))}
                  {cartTotal > 0 && (
                    <div className="flex justify-between items-baseline text-ink border-t-2 border-ink pt-2 mt-1">
                      <span className="font-bold">{t('cart.summary.total')}</span>
                      <span className="font-display text-2xl">₹{cartTotal.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Payment options */}
              <div className="space-y-3" role="radiogroup" aria-label={co.paymentHeading}>
                <p className="d2-kicker">{co.paymentHeading}</p>

                {/* COD */}
                <button onClick={() => setPayMethod('cod')}
                  role="radio" aria-checked={payMethod === 'cod'}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors text-left ${payMethod === 'cod' ? 'border-ink bg-haldi-light' : 'border-ink/20 hover:border-ink bg-white'}`}>
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${payMethod === 'cod' ? 'bg-ink text-white' : 'bg-paper text-ink border-2 border-ink/20'}`}>
                    <Banknote size={20} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-ink text-base">{co.cod.title}</p>
                    <p className="text-sm d2-muted mt-0.5">{co.cod.subtitle}</p>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${payMethod === 'cod' ? 'border-ink' : 'border-ink/30'}`}>
                    {payMethod === 'cod' && <div className="w-3 h-3 rounded-full bg-ink" />}
                  </div>
                </button>

                {/* UPI */}
                <button onClick={() => setPayMethod('upi')}
                  role="radio" aria-checked={payMethod === 'upi'}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors text-left ${payMethod === 'upi' ? 'border-ink bg-haldi-light' : 'border-ink/20 hover:border-ink bg-white'}`}>
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${payMethod === 'upi' ? 'bg-ink text-white' : 'bg-paper text-ink border-2 border-ink/20'}`}>
                    <Smartphone size={20} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-ink text-base">{co.upi.title}</p>
                    <p className="text-sm d2-muted mt-0.5">{co.upi.subtitle}</p>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${payMethod === 'upi' ? 'border-ink' : 'border-ink/30'}`}>
                    {payMethod === 'upi' && <div className="w-3 h-3 rounded-full bg-ink" />}
                  </div>
                </button>

                {/* UPI WhatsApp QR notice */}
                {payMethod === 'upi' && (
                  <div className="bg-white border-2 border-emerald-700 rounded-lg p-3.5 flex items-start gap-2.5">
                    <Smartphone size={16} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-ink leading-relaxed">{co.upi.whatsappNotice}</p>
                  </div>
                )}

                {payMethod === 'cod' && (
                  <div className="bg-white border-2 border-haldi rounded-lg p-3.5 flex items-start gap-2.5">
                    <AlertCircle size={16} className="text-ink shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-ink leading-relaxed">{co.cod.notice}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 pt-4 border-t-2 border-ink shrink-0">
              <button onClick={handlePlaceOrder} className="d2-btn-dark w-full">
                <Package size={18} aria-hidden="true" />
                {payMethod === 'cod' ? co.confirmCod : co.confirmUpi}
              </button>
            </div>
          </>
        )}

        {/* ── Processing ── */}
        {step === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 text-center" aria-live="polite" aria-busy="true">
            <Loader2 size={48} className="text-emerald-700 animate-spin" aria-hidden="true" />
            <p className="text-xl font-bold text-ink mt-6">{co.processing.heading}</p>
            <p className="text-base d2-muted mt-2">{co.processing.subtext}</p>
          </div>
        )}

        {/* ── Success ── */}
        {step === 'success' && (
          <div className="flex-1 flex flex-col items-center justify-center py-10 px-5 sm:px-6 text-center" aria-live="polite">
            <div className="w-20 h-20 rounded-full bg-emerald-700 text-white flex items-center justify-center mx-auto">
              <CheckCircle size={44} aria-hidden="true" />
            </div>
            <h3 className="text-3xl text-ink font-display mt-6 mb-2">{co.success.heading}</h3>
            <p className="d2-muted text-base max-w-xs mx-auto leading-relaxed">
              {co.success.message}{' '}
              <span className="font-bold text-ink">{addr.mobile}</span>{' '}
              {co.success.messageSuffix}
            </p>
            {payMethod === 'upi' && (
              <div className="mt-4 bg-white border-2 border-emerald-700 rounded-lg px-4 py-3 max-w-xs">
                <p className="text-sm text-ink leading-relaxed">
                  {co.upi.whatsappNotice}
                </p>
              </div>
            )}
            <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Link to="/history" onClick={onClose} className="d2-btn-outline">
                {co.success.viewOrders}
              </Link>
              <Link to="/products" onClick={onClose} className="d2-btn-dark">
                {co.success.shopMore}
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

// ── Main Cart ─────────────────────────────────────────────────
const Cart = () => {
  const { t, i18n } = useTranslation();
  const isHindi = i18n.language === 'hi';
  const c = t('cart', { returnObjects: true });

  const { cart, removeFromCart, updateQty, clearCart, deliveryAddress, cartTotal } = useCart();
  const { user } = useAuth();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [resumeCheckout, setResumeCheckout] = useState(false);

  // Guest pressed Checkout, then logged in: continue straight to checkout
  if (resumeCheckout && user) {
    setResumeCheckout(false);
    setAuthOpen(false);
    setCheckoutOpen(true);
  }

  const handleCheckout = () => {
    if (user) { setCheckoutOpen(true); return; }
    setResumeCheckout(true);
    setAuthOpen(true);
  };

  const addr = parseAddress(deliveryAddress);
  const totalItems = cart.reduce((s, i) => s + i.qty, 0);

  // Resolve bilingual product field in cart items
  const cartItemName = (item) => {
    if (isHindi && item.name_hi) return item.name_hi;
    return item.name;
  };
  const cartItemHeadline = (item) => {
    if (isHindi && item.headline_hi) return item.headline_hi;
    return item.headline;
  };

  return (
    <div className="min-h-screen bg-paper text-ink">

      <PageHeader
        title={c.heading}
        subtitle={cart.length > 0
          ? c.itemCount.replace('{{count}}', cart.length)
          : c.empty.heading}
      >
        <Link to="/products" className="self-start inline-flex items-center gap-2 min-h-[44px] text-emerald-700 hover:text-emerald-900 font-bold underline underline-offset-4">
          <ArrowLeft size={18} aria-hidden="true" /> {c.continueShopping}
        </Link>
      </PageHeader>

      <div className="d2-x d2-section">
        {cart.length === 0 ? (
          <div className="d2-card p-8 md:p-12 flex flex-col items-start gap-4">
            <div className="w-14 h-14 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <Leaf size={28} aria-hidden="true" />
            </div>
            <h2 className="d2-h2">{c.empty.heading}</h2>
            <p className="d2-lead">{c.empty.subtext}</p>
            <Link to="/products" className="d2-btn-dark">
              <ShoppingCart size={18} aria-hidden="true" /> {c.empty.browseBtn}
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">

            {/* Items */}
            <div className="space-y-4">
              <ul className="space-y-4">
                {cart.map((item) => (
                  <li key={item.id} className="d2-card p-4 sm:p-5 flex items-start gap-4">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-white border-2 border-ink/15 flex items-center justify-center shrink-0">
                      <Leaf size={28} className="text-emerald-700" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg text-ink leading-snug">{cartItemName(item)}</h3>
                      {cartItemHeadline(item) && (
                        <p className="text-sm font-bold text-emerald-700 uppercase tracking-wide mt-0.5 mb-1 line-clamp-1">
                          {cartItemHeadline(item)}
                        </p>
                      )}
                      {item.price != null && (
                        <p className="font-display text-2xl text-ink mb-3">₹{(item.price * item.qty).toLocaleString('en-IN')}</p>
                      )}
                      <div className="inline-flex items-center rounded-lg border-2 border-ink bg-white">
                        <button
                          onClick={() => updateQty(item.id, item.qty - 1)}
                          aria-label={c.item.decreaseQty}
                          className="w-11 h-11 flex items-center justify-center text-ink hover:bg-haldi-light rounded-l-md transition-colors">
                          <Minus size={16} strokeWidth={3} aria-hidden="true" />
                        </button>
                        <span className="font-display text-xl text-ink w-10 text-center" aria-label={`Quantity: ${item.qty}`}>{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.id, item.qty + 1)}
                          aria-label={c.item.increaseQty}
                          className="w-11 h-11 flex items-center justify-center text-ink hover:bg-haldi-light rounded-r-md transition-colors">
                          <Plus size={16} strokeWidth={3} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`${c.item.removeLabel}: ${cartItemName(item)}`}
                      className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-[#5C564B] hover:text-red-700 hover:bg-red-50 transition-colors">
                      <Trash2 size={20} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <button onClick={clearCart} className="min-h-[44px] text-sm font-bold text-red-700 hover:text-red-900 underline underline-offset-2">
                {c.item.clearAll}
              </button>
            </div>

            {/* Summary */}
            <aside className="d2-card p-5 sm:p-6 space-y-5 lg:sticky lg:top-28">
              <h2 className="text-ink text-3xl leading-tight">{c.summary.heading}</h2>

              {/* Address preview */}
              <div className="bg-white border-2 border-ink/15 rounded-lg p-4">
                <p className="d2-kicker flex items-center gap-1.5 mb-2">
                  <MapPin size={14} aria-hidden="true" /> {c.summary.deliverTo}
                </p>
                {addr ? (
                  <div className="space-y-1">
                    {addr.full_name && (
                      <div className="flex items-center gap-2">
                        <User size={14} className="text-emerald-700 shrink-0" aria-hidden="true" />
                        <p className="text-base font-bold text-ink">{addr.full_name}</p>
                      </div>
                    )}
                    {addr.mobile && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-emerald-700 shrink-0" aria-hidden="true" />
                        <p className="text-sm d2-muted">{addr.mobile}</p>
                      </div>
                    )}
                    <div className="flex items-start gap-2 pt-0.5">
                      <MapPin size={14} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-sm d2-muted leading-snug">
                        {[addr.flat, addr.area, addr.landmark, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm d2-muted">{c.summary.addressPlaceholder}</p>
                )}
              </div>

              {/* Totals */}
              <dl className="space-y-3 text-base">
                <div className="flex justify-between gap-4 d2-muted">
                  <dt>{c.summary.items}</dt><dd className="font-bold text-ink">{totalItems}</dd>
                </div>
                {cartTotal > 0 ? (
                  <>
                    <div className="flex justify-between gap-4 d2-muted">
                      <dt>{c.summary.subtotal}</dt><dd className="font-bold text-ink">₹{cartTotal.toLocaleString('en-IN')}</dd>
                    </div>
                    <div className="flex justify-between gap-4 d2-muted">
                      <dt>{c.summary.delivery}</dt><dd className="text-right">{c.summary.deliveryValue}</dd>
                    </div>
                    <div className="border-t-2 border-ink pt-3 flex justify-between items-baseline gap-4 text-ink">
                      <dt className="font-bold">{c.summary.total}</dt><dd className="font-display text-3xl">₹{cartTotal.toLocaleString('en-IN')}</dd>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between gap-4 d2-muted text-sm">
                    <dt>{c.summary.pricingLabel}</dt><dd className="text-right">{c.summary.pricingNote}</dd>
                  </div>
                )}
              </dl>

              <button
                onClick={handleCheckout}
                className="d2-btn-dark w-full">
                <Package size={18} aria-hidden="true" /> {user ? c.summary.checkoutBtn : t("checkoutGate.button")}
              </button>
              <p className="text-sm text-center d2-muted">{user ? c.summary.checkoutNote : t("checkoutGate.note")}</p>
            </aside>
          </div>
        )}
      </div>

      <AuthModal isOpen={authOpen} onClose={() => { setAuthOpen(false); setResumeCheckout(false); }} />

      {/* Checkout Popup */}
      <AnimatePresence>
        {checkoutOpen && (
          <CheckoutPopup
            cart={cart}
            cartTotal={cartTotal}
            onClose={() => setCheckoutOpen(false)}
            onSuccess={async () => { await clearCart(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Cart;
