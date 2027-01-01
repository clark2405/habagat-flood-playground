import React from "react";

/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Paralives-Style Illustrated Catalog Cards
   Warm pastel isometric miniatures outlined in soft cocoa ink
   (#4B3B31) so Build Mode reads like a cozy indie life sim.
   ───────────────────────────────────────────────────────────── */

const INK = "#4B3B31";

export const CatalogIllustration = React.memo(function CatalogIllustration({ id }) {
  const art = ILLUSTRATIONS[id] || ILLUSTRATIONS.house;
  return (
    <svg
      width="56"
      height="46"
      viewBox="0 0 56 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="cat-art-svg"
    >
      {art}
    </svg>
  );
});

const ILLUSTRATIONS = {
  // ── 8 Buildings ────────────────────────────────────────────
  nipa: (
    <>
      <ellipse cx="28" cy="40" rx="19" ry="4.5" fill="#E8DCC8" />
      <line x1="18" y1="30" x2="18" y2="39" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="25" y1="32" x2="25" y2="41" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="34" y1="31" x2="34" y2="40" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="40" y1="29" x2="40" y2="38" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <rect x="15" y="21" width="26" height="11" rx="1.5" fill="#B68356" stroke={INK} strokeWidth="1.6" />
      <rect x="24" y="24" width="6" height="8" rx="1" fill="#6F4C33" stroke={INK} strokeWidth="1.2" />
      <rect x="18" y="23.5" width="4.5" height="4" rx="0.8" fill="#FFF3CC" stroke={INK} strokeWidth="1.1" />
      <rect x="33" y="23.5" width="4.5" height="4" rx="0.8" fill="#FFF3CC" stroke={INK} strokeWidth="1.1" />
      <path d="M10 22 28 6 46 22Z" fill="#D5AD65" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M28 6 38 22H46L28 6Z" fill="#BD944C" opacity="0.55" />
    </>
  ),
  house: (
    <>
      <ellipse cx="28" cy="40" rx="20" ry="4.5" fill="#E8DCC8" />
      <rect x="12" y="34" width="32" height="5" rx="1.5" fill="#D9CEBC" stroke={INK} strokeWidth="1.4" />
      <rect x="14" y="20" width="28" height="16" rx="1.5" fill="#F6EBDC" stroke={INK} strokeWidth="1.6" />
      <rect x="25" y="27" width="6" height="9" rx="1" fill="#8A5E42" stroke={INK} strokeWidth="1.2" />
      <rect x="17" y="23.5" width="5.5" height="5.5" rx="0.9" fill="#CDE4EB" stroke={INK} strokeWidth="1.2" />
      <rect x="33.5" y="23.5" width="5.5" height="5.5" rx="0.9" fill="#CDE4EB" stroke={INK} strokeWidth="1.2" />
      <rect x="16" y="23.5" width="1.5" height="5.5" fill="#5AA8A4" />
      <rect x="39" y="23.5" width="1.5" height="5.5" fill="#5AA8A4" />
      <path d="M9 21 19 11h18l10 10Z" fill="#E06D53" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="19" y="10" width="18" height="2.4" rx="1" fill="#F6EBDC" stroke={INK} strokeWidth="1.1" />
    </>
  ),
  apartment: (
    <>
      <ellipse cx="28" cy="41" rx="19" ry="4" fill="#E8DCC8" />
      <rect x="15" y="8" width="26" height="31" rx="2" fill="#E2D6C5" stroke={INK} strokeWidth="1.6" />
      <rect x="13" y="6" width="30" height="4" rx="1" fill="#6F767F" stroke={INK} strokeWidth="1.4" />
      <rect x="30" y="2" width="7" height="5" rx="1.5" fill="#5AA8A4" stroke={INK} strokeWidth="1.2" />
      {[12, 20, 28].map((y) => (
        <g key={y}>
          <rect x="18.5" y={y} width="5" height="4.5" rx="0.7" fill="#FFF0C4" stroke={INK} strokeWidth="1" />
          <rect x="25.5" y={y} width="5" height="4.5" rx="0.7" fill="#CDE4EB" stroke={INK} strokeWidth="1" />
          <rect x="32.5" y={y} width="5" height="4.5" rx="0.7" fill="#FFF0C4" stroke={INK} strokeWidth="1" />
          {y < 28 && <line x1="16" y1={y + 6.5} x2="40" y2={y + 6.5} stroke="#4C6682" strokeWidth="2" />}
        </g>
      ))}
      <rect x="25" y="34" width="6" height="5" fill="#6F4C33" stroke={INK} strokeWidth="1" />
    </>
  ),
  store: (
    <>
      <ellipse cx="28" cy="40" rx="20" ry="4.5" fill="#E8DCC8" />
      <rect x="12" y="19" width="32" height="19" rx="1.5" fill="#F1C97A" stroke={INK} strokeWidth="1.6" />
      <rect x="16" y="25" width="14" height="7" rx="1" fill="#5B4434" stroke={INK} strokeWidth="1.2" />
      <line x1="14.5" y1="32" x2="31.5" y2="32" stroke="#FAF5EC" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="34" y="26" width="6" height="12" rx="1" fill="#8A5E42" stroke={INK} strokeWidth="1.2" />
      <path d="M9 19 47 13v6H9Z" fill="#A9B3BC" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 20h32v5c-2 2-5 2-6.5 0-1.5 2-4.5 2-6.5 0-2 2-5 2-6.5 0-1.5 2-4.5 2-6.5 0-1.5 2-4.5 2-6 0Z" fill="#E06D53" stroke={INK} strokeWidth="1.4" />
    </>
  ),
  hall: (
    <>
      <ellipse cx="28" cy="40" rx="22" ry="4.5" fill="#E8DCC8" />
      <rect x="10" y="19" width="36" height="19" rx="1.5" fill="#F7EEDE" stroke={INK} strokeWidth="1.6" />
      <rect x="21" y="25" width="14" height="13" fill="#E8DEC9" stroke={INK} strokeWidth="1.2" />
      <line x1="22.5" y1="25" x2="22.5" y2="38" stroke={INK} strokeWidth="2" />
      <line x1="33.5" y1="25" x2="33.5" y2="38" stroke={INK} strokeWidth="2" />
      <rect x="19" y="22.5" width="18" height="3.2" rx="1" fill="#46688A" stroke={INK} strokeWidth="1.2" />
      <path d="M7 20 18 10h20l11 10Z" fill="#C9644A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <line x1="9" y1="39" x2="9" y2="8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <rect x="9" y="8" width="8" height="5" rx="0.6" fill="#E06D53" stroke={INK} strokeWidth="1" />
      <rect x="9" y="8" width="8" height="2.5" fill="#4A86C8" />
    </>
  ),
  school: (
    <>
      <ellipse cx="28" cy="41" rx="23" ry="4" fill="#E8DCC8" />
      <line x1="12" y1="30" x2="12" y2="39" stroke={INK} strokeWidth="2.5" />
      <line x1="28" y1="30" x2="28" y2="39" stroke={INK} strokeWidth="2.5" />
      <line x1="44" y1="30" x2="44" y2="39" stroke={INK} strokeWidth="2.5" />
      <rect x="8" y="16" width="40" height="15" rx="1.5" fill="#9EC7DF" stroke={INK} strokeWidth="1.6" />
      {[12, 20, 31, 39].map((x) => (
        <rect key={x} x={x} y="20" width="5" height="6" rx="0.8" fill="#FFF3CC" stroke={INK} strokeWidth="1.1" />
      ))}
      <rect x="25.5" y="23" width="4.5" height="8" rx="0.8" fill="#8A5E42" stroke={INK} strokeWidth="1.1" />
      <path d="M5 17 28 6 51 17Z" fill="#74A878" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="19" y="14" width="18" height="3.2" rx="1" fill="#F2C864" stroke={INK} strokeWidth="1.1" />
    </>
  ),
  clinic: (
    <>
      <ellipse cx="28" cy="40" rx="20" ry="4.5" fill="#E8DCC8" />
      <rect x="12" y="18" width="32" height="20" rx="2" fill="#FAF5EC" stroke={INK} strokeWidth="1.6" />
      <rect x="12" y="18" width="32" height="4.5" fill="#5AA8A4" stroke={INK} strokeWidth="1.3" />
      <rect x="22" y="7" width="12" height="11" rx="2" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
      <path d="M26.5 9.5h3v6h-3zM25 11h6v3h-6z" fill="#E06D53" />
      <rect x="25" y="29" width="6" height="9" rx="1" fill="#8A5E42" stroke={INK} strokeWidth="1.2" />
      <rect x="15.5" y="26" width="6" height="5" rx="0.8" fill="#CDE4EB" stroke={INK} strokeWidth="1.1" />
      <rect x="34.5" y="26" width="6" height="5" rx="0.8" fill="#CDE4EB" stroke={INK} strokeWidth="1.1" />
    </>
  ),
  chapel: (
    <>
      <ellipse cx="28" cy="40" rx="19" ry="4.2" fill="#E8DCC8" />
      <rect x="14" y="20" width="28" height="18" rx="1.5" fill="#FAF5EC" stroke={INK} strokeWidth="1.6" />
      <path d="M24 38v-7a4 4 0 0 1 8 0v7Z" fill="#8A5E42" stroke={INK} strokeWidth="1.2" />
      <path d="M11 21 28 11 45 21Z" fill="#C9644A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="24" y="7" width="8" height="8" rx="1" fill="#F3E8D6" stroke={INK} strokeWidth="1.3" />
      <path d="M28 1.5v6M25.5 4h5" stroke="#E9B44C" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  bahay_bato: (
    <>
      <ellipse cx="28" cy="40" rx="22" ry="4.5" fill="#E8DCC8" />
      <rect x="12" y="25" width="32" height="13" rx="1" fill="#C7BEB0" stroke={INK} strokeWidth="1.6" />
      <path d="M24 38v-6.5a4 4 0 0 1 8 0V38Z" fill="#5D3E28" stroke={INK} strokeWidth="1.2" />
      <rect x="9" y="15" width="38" height="11" rx="1.2" fill="#F4E8D4" stroke={INK} strokeWidth="1.6" />
      {[13, 21, 30, 38].map((x) => (
        <rect key={x} x={x} y="18" width="5" height="5" rx="0.6" fill="#FFF2CC" stroke="#6B4423" strokeWidth="1.1" />
      ))}
      <line x1="9" y1="26" x2="47" y2="26" stroke="#6B4423" strokeWidth="1.8" />
      <path d="M6 16 17 6h22l11 10Z" fill="#C45C3B" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    </>
  ),
  evac_gym: (
    <>
      <ellipse cx="28" cy="41" rx="23" ry="4.2" fill="#E8DCC8" />
      <rect x="9" y="32" width="38" height="7" rx="1.5" fill="#E06D53" stroke={INK} strokeWidth="1.4" />
      <rect x="11" y="20" width="34" height="13" fill="#EAE0CE" stroke={INK} strokeWidth="1.3" />
      <line x1="11" y1="20" x2="11" y2="35" stroke={INK} strokeWidth="2.1" />
      <line x1="45" y1="20" x2="45" y2="35" stroke={INK} strokeWidth="2.1" />
      <path d="M6 22Q28 3 50 22Z" fill="#5A8AB5" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M12 19Q28 7 44 19" stroke="#FAF5EC" strokeWidth="1.4" opacity="0.7" />
      <rect x="20" y="18" width="16" height="4" rx="1" fill="#E9B44C" stroke={INK} strokeWidth="1" />
    </>
  ),
  palengke: (
    <>
      <ellipse cx="28" cy="41" rx="23" ry="4.2" fill="#E8DCC8" />
      <rect x="9" y="33" width="38" height="6" rx="1.2" fill="#DDD0BC" stroke={INK} strokeWidth="1.4" />
      <line x1="12" y1="20" x2="12" y2="35" stroke={INK} strokeWidth="2" />
      <line x1="44" y1="20" x2="44" y2="35" stroke={INK} strokeWidth="2" />
      <rect x="16" y="29" width="7" height="5" rx="1" fill="#E06D53" stroke={INK} strokeWidth="1.1" />
      <rect x="25" y="28" width="7" height="6" rx="1" fill="#E9B44C" stroke={INK} strokeWidth="1.1" />
      <rect x="34" y="29" width="7" height="5" rx="1" fill="#74A878" stroke={INK} strokeWidth="1.1" />
      <path d="M7 20h42v4H7Z" fill="#FAF5EC" stroke={INK} strokeWidth="1.2" />
      {[7, 19, 31, 43].map((x) => (
        <rect key={x} x={x} y="20" width="6" height="4" fill="#E06D53" />
      ))}
      <path d="M6 20 18 9h20l12 11Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="28" cy="26" r="1.6" fill="#FFF2B8" stroke={INK} strokeWidth="0.7" />
    </>
  ),
  bahay_villa: (
    <>
      <ellipse cx="28" cy="41" rx="23" ry="4.2" fill="#E8DCC8" />
      <rect x="10" y="24" width="36" height="15" rx="1" fill="#F4E8D4" stroke={INK} strokeWidth="1.6" />
      <path d="M15 39v-6a3 3 0 0 1 6 0v6ZM25 39v-6a3 3 0 0 1 6 0v6ZM35 39v-6a3 3 0 0 1 6 0v6Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.1" />
      <rect x="8" y="15" width="40" height="10" rx="1.2" fill="#FAF2E3" stroke={INK} strokeWidth="1.5" />
      <line x1="8" y1="25" x2="48" y2="25" stroke="#6B4423" strokeWidth="1.8" />
      <path d="M5 16 16 6h24l11 10Z" fill="#C45C3B" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="13" cy="26" r="2.2" fill="#E9B44C" stroke={INK} strokeWidth="0.8" />
      <circle cx="43" cy="26" r="2.2" fill="#E9B44C" stroke={INK} strokeWidth="0.8" />
    </>
  ),
  lighthouse: (
    <>
      <ellipse cx="28" cy="41" rx="19" ry="4" fill="#E8DCC8" />
      <path d="M20 39 23 13h10l3 26Z" fill="#FAF5EC" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M21.4 30h13.2l.8 6H20.6Z" fill="#C45C3B" />
      <path d="M22.5 19h11l.6 5H21.9Z" fill="#C45C3B" />
      <rect x="20" y="11" width="16" height="3" rx="1" fill="#E9B44C" stroke={INK} strokeWidth="1.2" />
      <rect x="23.5" y="6" width="9" height="5.5" rx="1" fill="#FFF2B8" stroke={INK} strokeWidth="1.3" />
      <path d="M21 6.5 28 2l7 4.5Z" fill="#A94432" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points="32,8 50,3 50,14" fill="#FFF2B8" opacity="0.55" />
    </>
  ),
  plaza_gazebo: (
    <>
      <ellipse cx="28" cy="41" rx="22" ry="4" fill="#E8DCC8" />
      <rect x="10" y="34" width="36" height="5" rx="1.2" fill="#DDD0BC" stroke={INK} strokeWidth="1.4" />
      <line x1="15" y1="21" x2="15" y2="34" stroke={INK} strokeWidth="1.9" />
      <line x1="41" y1="21" x2="41" y2="34" stroke={INK} strokeWidth="1.9" />
      <rect x="24" y="25" width="8" height="9" fill="#E9B44C" stroke={INK} strokeWidth="1.2" />
      <path d="M10 21 28 9l18 12Z" fill="#4A7048" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="28" cy="7.5" r="2.6" fill="#E9B44C" stroke={INK} strokeWidth="1.1" />
    </>
  ),
  ferris_wheel: (
    <>
      <ellipse cx="28" cy="42" rx="22" ry="3.5" fill="#E8DCC8" />
      <line x1="18" y1="40" x2="28" y2="21" stroke="#5C6770" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="38" y1="40" x2="28" y2="21" stroke="#5C6770" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="28" cy="21" r="14" fill="none" stroke={INK} strokeWidth="2.2" />
      <circle cx="28" cy="21" r="14" fill="none" stroke="#FAF5EC" strokeWidth="1" />
      <line x1="14" y1="21" x2="42" y2="21" stroke="#8C7E74" strokeWidth="1.2" />
      <line x1="28" y1="7" x2="28" y2="35" stroke="#8C7E74" strokeWidth="1.2" />
      <line x1="18" y1="11" x2="38" y2="31" stroke="#8C7E74" strokeWidth="1.2" />
      <line x1="38" y1="11" x2="18" y2="31" stroke="#8C7E74" strokeWidth="1.2" />
      {[
        [28, 7, "#E06D53"],
        [42, 21, "#5AA8A4"],
        [28, 35, "#E9B44C"],
        [14, 21, "#74A878"],
        [18, 11, "#6BA5CE"],
        [38, 11, "#E8879C"],
      ].map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill={c} stroke={INK} strokeWidth="1.1" />
      ))}
      <circle cx="28" cy="21" r="3" fill="#FFF2B8" stroke={INK} strokeWidth="1.2" />
    </>
  ),

  // ── Defenses & Yard Props ──────────────────────────────────
  seawall: (
    <>
      <path d="M4 34c5 3 10-3 15 0s10-3 15 0 10-3 18 0v6H4Z" fill="#7AC8C4" opacity="0.85" />
      <path d="M8 29 13 14h30l5 15Z" fill="#CFC7B8" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="11" y="13" width="34" height="4" rx="1.2" fill="#F7F1E5" stroke={INK} strokeWidth="1.4" />
      <rect x="12" y="19" width="32" height="3.5" fill="#E9B44C" />
      <path d="M5 35c5-2.5 10 2.5 15 0s10 2.5 15 0 10 2 16 0" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  sandbags: (
    <>
      <ellipse cx="28" cy="39" rx="22" ry="4" fill="#E8DCC8" />
      {[
        [10, 29], [22, 29], [34, 29],
        [16, 22], [28, 22],
        [22, 15],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="12" height="7" rx="3.5" fill={i % 2 ? "#DFCCA8" : "#D3BC94"} stroke={INK} strokeWidth="1.4" />
      ))}
    </>
  ),
  pumpstation: (
    <>
      <ellipse cx="28" cy="40" rx="21" ry="4.2" fill="#E8DCC8" />
      <rect x="10" y="31" width="36" height="7" rx="1.5" fill="#C9C1B3" stroke={INK} strokeWidth="1.4" />
      <rect x="12" y="15" width="22" height="19" rx="2" fill="#6AA5CE" stroke={INK} strokeWidth="1.6" />
      <rect x="10" y="13" width="26" height="3.5" rx="1" fill="#5A636C" stroke={INK} strokeWidth="1.3" />
      <rect x="34" y="21" width="13" height="4.5" rx="1.5" fill="#8C97A1" stroke={INK} strokeWidth="1.3" />
      <rect x="34" y="27" width="11" height="4" rx="1.5" fill="#8C97A1" stroke={INK} strokeWidth="1.3" />
      <circle cx="23" cy="9.5" r="3" fill="#5AA8A4" stroke={INK} strokeWidth="1.3" />
    </>
  ),
  siren: (
    <>
      <ellipse cx="28" cy="40" rx="13" ry="3.5" fill="#E8DCC8" />
      <rect x="26" y="11" width="4" height="29" rx="1" fill="#7B848E" stroke={INK} strokeWidth="1.4" />
      <path d="M26 17 16 12v10Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M30 17 40 12v10Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="38" cy="8" r="5" fill="#FDE79D" opacity="0.7" />
      <line x1="28" y1="11" x2="36" y2="9" stroke={INK} strokeWidth="1.8" />
      <circle cx="38" cy="8" r="2.6" fill="#E9B44C" stroke={INK} strokeWidth="1.2" />
    </>
  ),
  footbridge: (
    <>
      <path d="M6 34c7 2 14-2 22 0s14-2 22 0v6H6Z" fill="#7AC8C4" opacity="0.85" />
      <path d="M5 27Q28 14 51 27" stroke={INK} strokeWidth="2.2" fill="none" />
      <path d="M5 23Q28 10 51 23" stroke="#E06D53" strokeWidth="2.2" fill="none" />
      <path d="M5 29Q28 16 51 29v5Q28 21 5 34Z" fill="#DDD2C0" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {[14, 28, 42].map((x) => (
        <line key={x} x1={x} y1="18" x2={x} y2="26" stroke={INK} strokeWidth="1.5" />
      ))}
    </>
  ),
  shed: (
    <>
      <ellipse cx="28" cy="40" rx="20" ry="4" fill="#E8DCC8" />
      <rect x="11" y="34" width="34" height="4.5" rx="1" fill="#D5CBBC" stroke={INK} strokeWidth="1.3" />
      <line x1="15" y1="17" x2="15" y2="34" stroke={INK} strokeWidth="2" />
      <line x1="41" y1="17" x2="41" y2="34" stroke={INK} strokeWidth="2" />
      <rect x="19" y="27" width="18" height="3.5" rx="1" fill="#A8794F" stroke={INK} strokeWidth="1.2" />
      <path d="M9 17h38l-2.5-5H11.5Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="33" y="28" width="9" height="6" rx="1.5" fill="#E06D53" stroke={INK} strokeWidth="1.2" />
    </>
  ),
  court: (
    <>
      <path d="M8 31 28 20 48 31 28 42Z" fill="#E06D53" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="28" cy="31" rx="5" ry="2.8" fill="none" stroke="#FAF5EC" strokeWidth="1.4" />
      <line x1="18" y1="25.5" x2="38" y2="36.5" stroke="#FAF5EC" strokeWidth="1.3" />
      <line x1="40" y1="26" x2="40" y2="12" stroke={INK} strokeWidth="2" />
      <rect x="35" y="10" width="8" height="6" rx="1" fill="#FAF5EC" stroke={INK} strokeWidth="1.3" />
      <ellipse cx="36" cy="17" rx="2.5" ry="1" fill="none" stroke="#E06D53" strokeWidth="1.5" />
    </>
  ),
  rain_garden: (
    <>
      <ellipse cx="28" cy="40" rx="19" ry="4" fill="#E8DCC8" />
      <rect x="11" y="25" width="34" height="12" rx="3" fill="#CEC5B6" stroke={INK} strokeWidth="1.5" />
      <rect x="14" y="23" width="28" height="6" rx="2" fill="#81634C" />
      <circle cx="20" cy="21" r="6" fill="#74A878" stroke={INK} strokeWidth="1.4" />
      <circle cx="35" cy="21" r="5.5" fill="#88BC74" stroke={INK} strokeWidth="1.4" />
      <circle cx="28" cy="17" r="6.5" fill="#5AA8A4" stroke={INK} strokeWidth="1.4" />
      <circle cx="25" cy="16" r="2" fill="#F2C864" />
      <circle cx="36" cy="19" r="1.8" fill="#E06D53" />
    </>
  ),
  floodgate: (
    <>
      <path d="M4 34c6 2.5 11-2 17 0s11-2 17 0 11-2 14 0v6H4Z" fill="#7AC8C4" opacity="0.9" />
      <rect x="10" y="11" width="7" height="27" rx="1.5" fill="#CFC7B8" stroke={INK} strokeWidth="1.5" />
      <rect x="39" y="11" width="7" height="27" rx="1.5" fill="#CFC7B8" stroke={INK} strokeWidth="1.5" />
      <rect x="9" y="9" width="38" height="5" rx="1.5" fill="#7B848E" stroke={INK} strokeWidth="1.4" />
      <rect x="17" y="19" width="22" height="15" rx="1" fill="#4A7EA8" stroke={INK} strokeWidth="1.5" />
      <line x1="17" y1="24" x2="39" y2="24" stroke="#E9B44C" strokeWidth="1.8" />
      <line x1="17" y1="29" x2="39" y2="29" stroke="#FAF5EC" strokeWidth="1.2" opacity="0.7" />
      <circle cx="28" cy="6.5" r="2.8" fill="#E06D53" stroke={INK} strokeWidth="1.2" />
    </>
  ),
  fiesta_arch: (
    <>
      <ellipse cx="28" cy="40" rx="22" ry="3.8" fill="#E8DCC8" />
      <line x1="9" y1="10" x2="9" y2="39" stroke="#8A5E42" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="47" y1="10" x2="47" y2="39" stroke="#8A5E42" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M9 14Q28 28 47 14" stroke={INK} strokeWidth="1.5" fill="none" />
      {[
        [14, 17, "#E06D53"],
        [21, 20, "#E9B44C"],
        [28, 21, "#5AA8A4"],
        [35, 20, "#74A878"],
        [42, 17, "#6BA5CE"],
      ].map(([x, y, c], i) => (
        <polygon key={i} points={`${x - 3},${y - 1} ${x + 3},${y - 1} ${x},${y + 7}`} fill={c} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      ))}
      {[17, 28, 39].map((x) => (
        <circle key={x} cx={x} cy={x === 28 ? 19.5 : 16.5} r="2" fill="#FFF2B8" stroke={INK} strokeWidth="0.9" />
      ))}
    </>
  ),
  tree_cluster: (
    <>
      <ellipse cx="28" cy="39" rx="20" ry="4.5" fill="#B7CB91" stroke={INK} strokeWidth="1.4" />
      <path d="M18 35V22" stroke="#8A5E42" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="17" cy="18" r="8" fill="#639660" stroke={INK} strokeWidth="1.4" />
      <circle cx="24" cy="14" r="6.5" fill="#78AE7C" stroke={INK} strokeWidth="1.3" />
      <path d="M36 35Q39 24 37 14" stroke="#9B724E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M37 14Q44 10 49 16M37 14Q31 9 27 15M37 14Q43 18 46 23" stroke="#74A878" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="24" y="31" width="11" height="3.5" rx="1" fill="#A8794F" stroke={INK} strokeWidth="1.1" />
    </>
  ),
  rescue_dock: (
    <>
      <path d="M4 33c7 2.5 14-2 22 0s14-2 26 0v8H4Z" fill="#7AC8C4" opacity="0.9" />
      <line x1="12" y1="25" x2="12" y2="37" stroke="#6F4C33" strokeWidth="2.5" />
      <line x1="30" y1="25" x2="30" y2="37" stroke="#6F4C33" strokeWidth="2.5" />
      <rect x="7" y="20" width="28" height="6" rx="1" fill="#C9A06B" stroke={INK} strokeWidth="1.5" />
      <path d="M32 30h16l-3 5H35Z" fill="#E06D53" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <line x1="10" y1="20" x2="10" y2="11" stroke={INK} strokeWidth="2" />
      <circle cx="10" cy="9.5" r="3" fill="#FDE79D" stroke={INK} strokeWidth="1.1" />
      <circle cx="28" cy="18" r="3" fill="none" stroke="#E06D53" strokeWidth="2" />
    </>
  ),
  retention_pond: (
    <>
      <ellipse cx="28" cy="40" rx="22" ry="4" fill="#E8DCC8" />
      <path d="M7 28 28 16 49 28 28 40Z" fill="#CFC7B8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 28 28 19 44 28 28 37Z" fill="#6EC2BE" stroke="#3F8783" strokeWidth="1.2" strokeLinejoin="round" />
      <ellipse cx="22" cy="27" rx="3.4" ry="2" fill="#639B62" stroke={INK} strokeWidth="0.9" />
      <circle cx="22" cy="26" r="1.4" fill="#F4B6C2" />
      <ellipse cx="33" cy="29" rx="3" ry="1.8" fill="#74A878" stroke={INK} strokeWidth="0.9" />
      <path d="M18 33l10-6 10 6-4 2-6-3.5-6 3.5Z" fill="#C9A06B" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <circle cx="11" cy="20" r="2.2" fill="#FFF2B8" stroke={INK} strokeWidth="0.9" />
      <line x1="11" y1="22" x2="11" y2="29" stroke={INK} strokeWidth="1.5" />
    </>
  ),
  spillway: (
    <>
      <path d="M4 33c7 2.5 14-2 22 0s14-2 26 0v8H4Z" fill="#7AC8C4" opacity="0.9" />
      <path d="M8 18h10l6 15H8Z" fill="#CFC7B8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M48 18H38l-6 15h16Z" fill="#CFC7B8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="18" y="21" width="20" height="5" fill="#5AA8A4" stroke={INK} strokeWidth="1.3" />
      <rect x="18" y="26" width="20" height="4" fill="#B5AFA2" stroke={INK} strokeWidth="1.1" />
      <path d="M18 22h20" stroke="#FAF5EC" strokeWidth="2.1" strokeLinecap="round" strokeDasharray="3 2" />
    </>
  ),
  parol_lamp: (
    <>
      <ellipse cx="28" cy="41" rx="14" ry="3.2" fill="#E8DCC8" />
      <line x1="28" y1="18" x2="28" y2="40" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <polygon points="28,6 31.2,13.5 39,14 33,19.2 35,27 28,22.8 21,27 23,19.2 17,14 24.8,13.5" fill="#FDE79D" stroke="#C45C3B" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="28" cy="17.2" r="3" fill="#E06D53" stroke={INK} strokeWidth="0.9" />
      <line x1="23" y1="27" x2="21" y2="33" stroke="#E06D53" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="33" y1="27" x2="35" y2="33" stroke="#5AA8A4" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  boardwalk_pier: (
    <>
      <path d="M4 34c7 2.5 14-2 22 0s14-2 26 0v8H4Z" fill="#7AC8C4" opacity="0.9" />
      <line x1="10" y1="26" x2="10" y2="37" stroke="#6F4C33" strokeWidth="2.4" />
      <line x1="28" y1="26" x2="28" y2="37" stroke="#6F4C33" strokeWidth="2.4" />
      <line x1="46" y1="26" x2="46" y2="37" stroke="#6F4C33" strokeWidth="2.4" />
      <rect x="6" y="23" width="44" height="5" rx="1" fill="#C9A06B" stroke={INK} strokeWidth="1.5" />
      <path d="M10 23 19 13l9 10Z" fill="#E06D53" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M15 23l4-10 4 10Z" fill="#FAF5EC" opacity="0.78" />
      <path d="M31 23 39 14l8 9Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <line x1="49" y1="23" x2="49" y2="12" stroke={INK} strokeWidth="1.8" />
      <circle cx="49" cy="10.5" r="2.6" fill="#FFF2B8" stroke={INK} strokeWidth="0.9" />
    </>
  ),
  mangrove: (
    <>
      <ellipse cx="28" cy="39" rx="18" ry="4" fill="#8DD0CC" />
      <path d="M26 24c-2 6-6 11-8 14M28 24v15M30 24c2 6 6 11 8 14" stroke="#855E40" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="20" cy="19" r="6.5" fill="#639660" stroke={INK} strokeWidth="1.4" />
      <circle cx="35" cy="20" r="6" fill="#74A878" stroke={INK} strokeWidth="1.4" />
      <circle cx="28" cy="14" r="7.5" fill="#82B66D" stroke={INK} strokeWidth="1.5" />
    </>
  ),
  drain: (
    <>
      <path d="M8 29 28 19 48 29 28 39Z" fill="#CFC7B8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16 29 28 23 40 29 28 35Z" fill="#5AA8A4" stroke={INK} strokeWidth="1.4" />
      <line x1="20" y1="27" x2="32" y2="33" stroke={INK} strokeWidth="1.4" />
      <line x1="24" y1="25" x2="36" y2="31" stroke={INK} strokeWidth="1.4" />
      <rect x="33" y="13" width="10" height="9" rx="1.5" fill="#B57552" stroke={INK} strokeWidth="1.4" />
    </>
  ),

  // ── 9 Terrain & Street Brushes ─────────────────────────────
  raise: (
    <>
      <path d="M6 36Q28 6 50 36Z" fill="#B7CB91" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M28 29V15m-5 5 5-5 5 5" stroke="#E06D53" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  lower: (
    <>
      <path d="M6 19h10l6 12h12l6-12h10v18H6Z" fill="#C7D29E" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M18 28h20l-2 9H20Z" fill="#7AC8C4" />
      <path d="M28 8v15m-5-5 5 5 5-5" stroke="#5AA8A4" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  flatten: (
    <>
      <path d="M8 34v-8l10-4h20l10 4v8Z" fill="#D4C29A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M8 26 18 22h20l10 4-10 3H18Z" fill="#A9C88B" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M20 14h16" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
    </>
  ),
  smooth: (
    <>
      <path d="M6 34c8-18 16-2 24-12s12 2 20 12Z" fill="#A7C992" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 17c10-8 24-8 36 0" stroke="#E9B44C" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />
    </>
  ),
  road: (
    <>
      <path d="M17 8h22l9 30H8Z" fill="#6F7177" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <line x1="28" y1="12" x2="28" y2="17" stroke="#FAF5EC" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="28" y1="22" x2="28" y2="27" stroke="#FAF5EC" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="28" y1="32" x2="28" y2="36" stroke="#FAF5EC" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  bioswale: (
    <>
      <path d="M11 33 28 19 45 33 28 41Z" fill="#78AE7C" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="22" cy="30" rx="4" ry="2.2" fill="#EFE6D8" stroke={INK} strokeWidth="1.1" />
      <ellipse cx="33" cy="28" rx="3.5" ry="2" fill="#EFE6D8" stroke={INK} strokeWidth="1.1" />
      <circle cx="28" cy="24" r="3" fill="#5AA8A4" />
    </>
  ),
  plaza: (
    <>
      <path d="M9 28 28 17 47 28 28 39Z" fill="#E6D2B2" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M19 28 28 23 37 28 28 33Z" fill="#F6EBDC" stroke={INK} strokeWidth="1.1" />
      <line x1="18" y1="22.5" x2="38" y2="33.5" stroke="#CBB28D" strokeWidth="1.2" />
      <line x1="38" y1="22.5" x2="18" y2="33.5" stroke="#CBB28D" strokeWidth="1.2" />
    </>
  ),
  water: (
    <>
      <path d="M28 7s12 13 12 22a12 12 0 1 1-24 0C16 20 28 7 28 7Z" fill="#7AC8C4" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M22 28a6 6 0 0 0 5 6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
    </>
  ),
  clear: (
    <>
      <ellipse cx="28" cy="38" rx="16" ry="3.5" fill="#E8DCC8" />
      <path d="M18 33 27 21l8 6-9 11Z" fill="#E9B44C" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <line x1="31" y1="24" x2="40" y2="11" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 14l1.5 3.5L19 19l-3.5 1.5L14 24l-1.5-3.5L9 19l3.5-1.5Z" fill="#E06D53" />
    </>
  ),
  demolish: (
    <>
      <ellipse cx="28" cy="39" rx="19" ry="4" fill="#E8DCC8" />
      <circle cx="13" cy="24" r="2.6" fill="#FAF5EC" stroke="#D5C8B5" strokeWidth="1" />
      <circle cx="17" cy="19" r="1.9" fill="#FAF5EC" stroke="#D5C8B5" strokeWidth="0.9" />
      <rect x="13" y="21" width="15" height="9" rx="2" fill="#E9B44C" stroke={INK} strokeWidth="1.5" />
      <path d="M16 21v-5.5a1.5 1.5 0 0 1 1.5-1.5h7a1.5 1.5 0 0 1 1.5 1.5V21Z" fill="#E06D53" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="18.2" y="15.8" width="5.6" height="4" rx="0.7" fill="#CDE4EB" stroke={INK} strokeWidth="0.9" />
      <rect x="11" y="29" width="19" height="6.5" rx="3.2" fill="#5A534E" stroke={INK} strokeWidth="1.5" />
      <circle cx="15" cy="32.3" r="1.3" fill="#D4C9B8" />
      <circle cx="20.5" cy="32.3" r="1.3" fill="#D4C9B8" />
      <circle cx="26" cy="32.3" r="1.3" fill="#D4C9B8" />
      <line x1="28" y1="28.5" x2="36.5" y2="30" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M36 22.5c3.5 1 5.5 6.5 3.8 13H35.5c1.5-4.5.8-9.5.5-13Z" fill="#C9735B" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <line x1="36.5" y1="35.5" x2="41.2" y2="35.5" stroke="#B03F29" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  panaderya: (
    <>
      <ellipse cx="28" cy="40" rx="20" ry="4.5" fill="#E8DCC8" />
      <rect x="37" y="6" width="5" height="12" rx="1" fill="#C46A4A" stroke={INK} strokeWidth="1.4" />
      <circle cx="39.5" cy="4" r="2.1" fill="#FFFFFF" opacity="0.88" />
      <rect x="12" y="19" width="32" height="19" rx="1.5" fill="#F7EEDE" stroke={INK} strokeWidth="1.6" />
      <rect x="15" y="25" width="16" height="8" rx="1" fill="#FFF0C4" stroke={INK} strokeWidth="1.2" />
      <circle cx="19" cy="29.5" r="2.1" fill="#D99B4E" />
      <circle cx="23.5" cy="29.5" r="2.1" fill="#C9873E" />
      <circle cx="27.5" cy="29.5" r="2.1" fill="#E5AE5C" />
      <rect x="34" y="26" width="6" height="12" rx="1" fill="#8A5E42" stroke={INK} strokeWidth="1.2" />
      <path d="M9 20 19 11h18l10 9Z" fill="#DF7447" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 21h32v4c-2 1.8-4.5 1.8-6 0-1.5 1.8-4.5 1.8-6 0-1.5 1.8-4.5 1.8-6 0-1.5 1.8-4.5 1.8-6 0-1.5 1.8-4.5 1.8-6 0Z" fill="#E9B44C" stroke={INK} strokeWidth="1.3" />
    </>
  ),
  jeepney_stop: (
    <>
      <ellipse cx="28" cy="40" rx="22" ry="4.5" fill="#E8DCC8" />
      <rect x="8" y="34" width="40" height="4" rx="1" fill="#D4CCC0" stroke={INK} strokeWidth="1.3" />
      <line x1="12" y1="34" x2="12" y2="14" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <line x1="30" y1="34" x2="30" y2="14" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M8 15 11 9h21l3 6Z" fill="#4B9B96" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="19" y="23" width="27" height="10" rx="2" fill="#E06D53" stroke={INK} strokeWidth="1.5" />
      <rect x="19" y="21" width="25" height="3.2" rx="1" fill="#FAF5EC" stroke={INK} strokeWidth="1.1" />
      <rect x="23" y="25.5" width="12" height="3.5" rx="0.7" fill="#CDE4EB" stroke={INK} strokeWidth="0.9" />
      <rect x="42" y="26" width="5.5" height="6.5" rx="1" fill="#E9B44C" stroke={INK} strokeWidth="1.2" />
      <circle cx="24" cy="34" r="3" fill="#4A403A" stroke={INK} strokeWidth="1" />
      <circle cx="40" cy="34" r="3" fill="#4A403A" stroke={INK} strokeWidth="1" />
    </>
  ),
};
