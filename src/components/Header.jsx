// src/components/Header.jsx — theme D2
// Logo on the left, the five main links centred, language switch on the right.
// Account, cart and secondary links live in the footer.

import React, { useEffect, useRef, useState } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShoppingCart, User, LogOut, LayoutDashboard, CalendarCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import AuthModal from "./AuthModal";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { CLINIC_PHONE, CLINIC_PHONE_DISPLAY } from "../lib/contact";

const NAV_LINKS = [
  { labelKey: "nav.services", to: "/services" },
  { labelKey: "nav.doctors",  to: "/doctors" },
  { labelKey: "nav.products", to: "/products" },
  { labelKey: "nav.blog",     to: "/blogs" },
  { labelKey: "nav.contact",  to: "/contact" },
];

const Header = () => {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef     = useRef(null);
  const userMenuRef = useRef(null);
  const location    = useLocation();
  const { cartCount } = useCart();
  const { user, profile, signOut, isAdmin, isDoctor } = useAuth();
  const dashboardLink = isAdmin ? "/admin-dashboard" : isDoctor ? "/doctor-dashboard" : null;
  const iconBtn = "relative w-10 h-11 sm:w-11 flex items-center justify-center rounded-lg text-ink hover:bg-haldi-light transition-colors";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the phone menu whenever the page changes
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMenuOpen(false);
    setUserMenuOpen(false);
  }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isActive = (to) => location.pathname.startsWith(to);

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-50 bg-paper border-b-2 border-ink transition-shadow duration-300 ${
          scrolled ? "shadow-md" : ""
        }`}
      >
        {/* Top bar: hours + phone (desktop only, hides once the page scrolls) */}
        <div
          className={`hidden lg:block bg-haldi text-ink overflow-hidden transition-all duration-300 ${
            scrolled ? "max-h-0" : "max-h-10"
          }`}
        >
          <div className="flex items-center justify-between d2-x py-2 text-sm font-semibold">
            <span>{t("topBar.hours")}</span>
            <a href={`tel:${CLINIC_PHONE}`} className="text-ink hover:underline">
              {t("topBar.contact")} {CLINIC_PHONE_DISPLAY}
            </a>
          </div>
        </div>

        <div className="d2-x py-2.5 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0 justify-self-start" aria-label={t("nav.home")}>
            <img
              src="/images/SMAC_logo.webp"
              alt=""
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 object-contain rounded-full"
            />
            <span className="leading-tight">
              <span className="block font-display text-ink text-base sm:text-lg md:text-[22px] leading-none whitespace-nowrap">{t("brand.name")}</span>
              <span className="block text-[#4A453C] text-xs md:text-[13px] font-semibold mt-0.5">
                {t("brand.subtitle")}<span className="hidden sm:inline">, {t("brand.place")}</span>
              </span>
            </span>
          </Link>

          {/* Desktop nav — centred */}
          <nav aria-label={t("nav.toggleMenu")} className="hidden lg:flex items-center justify-center gap-6 lg:gap-9 text-[15px] lg:text-base font-semibold text-ink">
            {NAV_LINKS.map(({ labelKey, to }) => (
              <Link
                key={to}
                to={to}
                aria-current={isActive(to) ? "page" : undefined}
                className={`py-1 border-b-[3px] transition-colors whitespace-nowrap ${
                  isActive(to) ? "border-haldi" : "border-transparent hover:border-haldi/60"
                }`}
              >
                {t(labelKey)}
              </Link>
            ))}
          </nav>

          {/* Right: language, cart, account (icons); menu button on phones */}
          <div className="flex items-center gap-0 sm:gap-1 shrink-0 justify-self-end">
            <LanguageSwitcher />

            <Link to="/cart" className={iconBtn} aria-label={t("nav.cartLabel")} title={t("nav.cartLabel")}>
              <ShoppingCart size={22} aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-haldi text-ink text-[10px] font-bold leading-[18px] text-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Account (desktop): opens login, or a small menu once logged in */}
            <div className="relative hidden lg:block" ref={userMenuRef}>
              <button
                type="button"
                className={iconBtn}
                onClick={() => (user ? setUserMenuOpen(o => !o) : setAuthOpen(true))}
                aria-label={user ? t("nav.account") : t("nav.registerLogin")}
                title={user ? t("nav.account") : t("nav.registerLogin")}
                aria-expanded={user ? userMenuOpen : undefined}
              >
                {user ? (
                  <span className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-bold">
                    {(profile?.full_name || user.email)?.[0]?.toUpperCase()}
                  </span>
                ) : (
                  <User size={22} aria-hidden="true" />
                )}
              </button>

              {user && userMenuOpen && (
                <div className="absolute right-0 top-12 w-56 bg-paper border-2 border-ink rounded-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-ink/10 mb-1">
                    <p className="text-sm font-bold text-ink truncate">{profile?.full_name || t("nav.account")}</p>
                    <p className="text-xs d2-muted truncate">{user.email}</p>
                  </div>
                  <Link to="/history" className="flex items-center gap-2 px-4 min-h-[44px] text-sm font-semibold text-ink hover:bg-haldi-light">
                    <CalendarCheck size={16} aria-hidden="true" /> {t("nav.history")}
                  </Link>
                  {dashboardLink && (
                    <Link to={dashboardLink} className="flex items-center gap-2 px-4 min-h-[44px] text-sm font-semibold text-ink hover:bg-haldi-light">
                      <LayoutDashboard size={16} aria-hidden="true" /> {t("nav.dashboard")}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); signOut(); }}
                    className="w-full flex items-center gap-2 px-4 min-h-[44px] text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <LogOut size={16} aria-hidden="true" /> {t("nav.signOut")}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="lg:hidden text-ink w-10 h-11 flex items-center justify-center"
              onClick={() => setMenuOpen(o => !o)}
              aria-label={t("nav.toggleMenu")}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      </header>

      {/* Phone menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <Motion.div
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <Motion.nav
              ref={menuRef}
              aria-label={t("nav.toggleMenu")}
              className="fixed top-[68px] left-0 right-0 bg-paper border-b-2 border-ink z-50 lg:hidden"
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <ul className="d2-x py-4">
                {NAV_LINKS.map(({ labelKey, to }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={isActive(to) ? "page" : undefined}
                      className={`flex items-center min-h-[48px] text-lg font-semibold text-ink border-b border-ink/10 ${
                        isActive(to) ? "underline decoration-haldi decoration-[3px] underline-offset-4" : ""
                      }`}
                    >
                      {t(labelKey)}
                    </Link>
                  </li>
                ))}
                <li className="pt-3">
                  {user ? (
                    <div className="flex flex-col gap-1">
                      <Link to="/history" className="flex items-center gap-2 min-h-[48px] text-lg font-semibold text-ink"><CalendarCheck size={18} aria-hidden="true" /> {t("nav.history")}</Link>
                      {dashboardLink && <Link to={dashboardLink} className="flex items-center gap-2 min-h-[48px] text-lg font-semibold text-ink"><LayoutDashboard size={18} aria-hidden="true" /> {t("nav.dashboard")}</Link>}
                      <button type="button" onClick={() => { setMenuOpen(false); signOut(); }} className="flex items-center gap-2 min-h-[48px] text-lg font-semibold text-red-700"><LogOut size={18} aria-hidden="true" /> {t("nav.signOut")}</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => { setMenuOpen(false); setAuthOpen(true); }} className="d2-btn-dark w-full">
                      <User size={18} aria-hidden="true" /> {t("nav.registerLogin")}
                    </button>
                  )}
                </li>
              </ul>
            </Motion.nav>
          </>
        )}
      </AnimatePresence>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
};

export default Header;
