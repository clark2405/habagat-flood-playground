import React from "react";
import { Icons } from "./Icons";
import { computeResidentThought } from "../residentData";

/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Resident Inspector Card ("Kapitbahay")
   Cozy oat-paper character card showing an SVG portrait, live
   mood/thought reaction, home link, and Follow Camera toggle.
   ───────────────────────────────────────────────────────────── */

function ResidentPortrait({ profile }) {
  const skin = profile.skinTone || "#D9A57C";
  const hair = profile.hairColor || "#3A2B24";
  const shirt = profile.shirtColor || "#5AA8A4";
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true" className="res-portrait-svg">
      <circle cx="28" cy="28" r="26" fill="#ECE2D2" stroke="#D0BFA7" strokeWidth="2" />
      <path d="M12 52c2-11 9-16 16-16s14 5 16 16" fill={shirt} stroke="#4B3B31" strokeWidth="1.6" />
      <rect x="24" y="31" width="8" height="7" rx="3" fill={skin} />
      <circle cx="28" cy="24" r="10.5" fill={skin} stroke="#4B3B31" strokeWidth="1.5" />
      <path d="M17.5 23c0-7 4.8-12 10.5-12s10.5 5 10.5 12c-2-3.5-5.5-5-10.5-5s-8.5 1.5-10.5 5Z" fill={hair} />
      {profile.hasHat && (
        <path d="M11 19 28 7 45 19Z" fill="#E7C682" stroke="#4B3B31" strokeWidth="1.5" strokeLinejoin="round" />
      )}
      <circle cx="24.2" cy="24.2" r="1.4" fill="#3E322B" />
      <circle cx="31.8" cy="24.2" r="1.4" fill="#3E322B" />
      <circle cx="21.5" cy="26.8" r="1.7" fill="#E06D53" opacity="0.32" />
      <circle cx="34.5" cy="26.8" r="1.7" fill="#E06D53" opacity="0.32" />
      <path d="M24.5 28.6q3.5 2.6 7 0" stroke="#4B3B31" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default React.memo(function ResidentCard({
  profile,
  liveState,
  homeHouse,
  context,
  isFollowing,
  onToggleFollow,
  onFocusHome,
  onPrev,
  onNext,
  onClose,
}) {
  if (!profile) return null;
  const info = computeResidentThought(profile, liveState || {}, context || {});

  return (
    <aside id="resident-card" className="para-card hud-interactive design-studio-panel resident-card">
      <div className="pm-header">
        <div className="pm-kicker">
          <Icons.Users style={{ width: 11, height: 11 }} />
          KAPITBAHAY
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button id="res-prev-btn" type="button" className="pm-icon-btn sm" onClick={onPrev} title="Previous resident">
            <Icons.ChevronLeft style={{ width: 13, height: 13 }} />
          </button>
          <button id="res-next-btn" type="button" className="pm-icon-btn sm" onClick={onNext} title="Next resident">
            <Icons.ChevronRight style={{ width: 13, height: 13 }} />
          </button>
          <button id="res-close-btn" type="button" className="pm-icon-btn sm" onClick={onClose} aria-label="Close Resident Card">
            <Icons.X style={{ width: 13, height: 13 }} />
          </button>
        </div>
      </div>

      <div className="res-hero">
        <ResidentPortrait profile={profile} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2 id="res-name" className="pm-title" style={{ marginBottom: 2 }}>{profile.name}</h2>
          <div className="pm-hint">{profile.role}</div>
          <div className="res-badges">
            <span className="res-trait-pill">{profile.trait}</span>
            <span
              className="pm-status-pill"
              style={{
                padding: "2px 7px",
                fontSize: 10,
                color: info.statusColor,
                background: `${info.statusColor}1A`,
                borderColor: `${info.statusColor}44`,
              }}
            >
              <span className="pm-status-dot" style={{ background: info.statusColor }} />
              {info.status}
            </span>
          </div>
        </div>
      </div>

      <div className="res-thought-bubble">
        “{info.thought}”
      </div>

      <div className="pm-field">
        <div className="pm-label-row">
          <span className="pm-label">Mood</span>
          <span className="pm-hint">{info.moodScore}%</span>
        </div>
        <div className="res-mood-track">
          <div
            className="res-mood-fill"
            style={{
              width: `${info.moodScore}%`,
              background: info.moodScore >= 70 ? "var(--accent-sage)" : info.moodScore >= 45 ? "var(--accent-honey)" : "var(--accent-apricot)",
            }}
          />
        </div>
      </div>

      <div className="res-trip-row">
        <div className="pm-hint" style={{ fontSize: 10 }}>Current Trip</div>
        <div id="res-trip" className="res-trip-val">
          {liveState?.onBridge
            ? `Crossing Bridge${liveState?.destinationName ? ` → ${liveState.destinationName}` : ""}`
            : liveState?.destinationName
            ? `${liveState?.activity || "Heading"} → ${liveState.destinationName}`
            : liveState?.activity || "Strolling Barangay"}
        </div>
      </div>

      <div className="res-home-row">
        <div style={{ minWidth: 0 }}>
          <div className="pm-hint" style={{ fontSize: 10 }}>Home</div>
          <div className="pm-label" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {homeHouse ? homeHouse.name : "Roaming Barangay"}
          </div>
        </div>
        {homeHouse && (
          <button
            id="res-focus-home"
            type="button"
            className="paper-pill"
            onClick={() => onFocusHome(homeHouse)}
            title="Glide camera to home"
          >
            <Icons.Home style={{ width: 11, height: 11 }} />
            Focus Home
          </button>
        )}
      </div>

      <button
        id="res-follow-btn"
        type="button"
        className={`pm-gate-btn ${isFollowing ? "open" : ""}`}
        onClick={onToggleFollow}
      >
        <Icons.Crosshair style={{ width: 14, height: 14 }} />
        {isFollowing ? "Following Camera (move to stop)" : "Follow Camera"}
      </button>
    </aside>
  );
});
