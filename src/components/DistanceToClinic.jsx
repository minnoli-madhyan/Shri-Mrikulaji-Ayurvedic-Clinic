// src/components/DistanceToClinic.jsx — opt-in "How far is the clinic?".
// Asks for location only when the visitor presses the button, computes the straight-line distance
// on the device (nothing is stored or sent), shows the accuracy, and always offers Google Maps
// directions as the no-permission alternative.
import React, { useState } from "react";
import { MapPin, Navigation, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

const CLINIC = { lat: 27.6845285, lng: 78.3797649 };
const MAPS = `https://www.google.com/maps/dir/?api=1&destination=${CLINIC.lat},${CLINIC.lng}`;

const km = (a, b) => {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

const DistanceToClinic = ({ dark = false }) => {
  const { t } = useTranslation();
  const [state, setState] = useState({ status: "idle" }); // idle | locating | done | denied | unsupported

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setState({ status: "unsupported" });
      return;
    }
    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const d = km({ lat: pos.coords.latitude, lng: pos.coords.longitude }, CLINIC);
        setState({ status: "done", km: d < 10 ? d.toFixed(1) : Math.round(d), acc: Math.round(pos.coords.accuracy) });
      },
      () => setState({ status: "denied" }),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  const box = dark ? "bg-emerald-800/60 border-white/15 text-white" : "bg-white border-ink/15 text-ink";
  const muted = dark ? "text-emerald-100" : "d2-muted";

  return (
    <div className={`rounded-xl border-2 p-4 md:p-5 ${box}`}>
      <p className="font-display text-xl md:text-2xl leading-tight flex items-center gap-2">
        <MapPin size={22} className="text-haldi shrink-0" aria-hidden="true" /> {t("distance.title")}
      </p>
      <p className={`text-sm md:text-base mt-1 ${muted}`}>{t("distance.lead")}</p>

      <div aria-live="polite" className="min-h-[1.5rem] mt-2">
        {state.status === "locating" && (
          <p className="flex items-center gap-2 font-semibold"><Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t("distance.locating")}</p>
        )}
        {state.status === "done" && (
          <>
            <p className="font-display text-2xl md:text-3xl text-haldi leading-tight">{t("distance.km", { km: state.km })}</p>
            <p className={`text-sm ${muted}`}>{t("distance.accuracy", { m: state.acc })}</p>
          </>
        )}
        {state.status === "denied" && <p className="text-sm font-semibold">{t("distance.denied")}</p>}
        {state.status === "unsupported" && <p className="text-sm font-semibold">{t("distance.unsupported")}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
        {state.status !== "done" && (
          <button type="button" onClick={locate} disabled={state.status === "locating"} className={dark ? "d2-btn-haldi" : "d2-btn-dark"}>
            <MapPin size={18} aria-hidden="true" /> {t("distance.button")}
          </button>
        )}
        <a href={MAPS} target="_blank" rel="noopener noreferrer" className={dark ? "d2-btn border-2 border-white/60 text-white hover:bg-white/10" : "d2-btn-outline"}>
          <Navigation size={18} aria-hidden="true" /> {t("distance.directions")}
        </a>
      </div>
    </div>
  );
};

export default DistanceToClinic;
