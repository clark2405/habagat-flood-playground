import React from "react";
import { Icons } from "./Icons";
import {
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  WALL_SWATCHES,
  ROOF_SWATCHES,
  ACCENT_SWATCHES,
  COURT_SWATCHES,
  ROOF_STYLES,
  STILT_OPTIONS,
  BUILDING_ADDONS,
} from "../barangayData";

function SwatchRow({ label, swatches, value, onChange, prefixId }) {
  return (
    <div className="pm-field">
      <div className="pm-label-row">
        <span className="pm-label">{label}</span>
        <span className="pm-hint">
          {swatches.find((s) => s.hex.toLowerCase() === String(value).toLowerCase())?.name || value}
        </span>
      </div>
      <div className="pm-swatches">
        {swatches.map((s) => {
          const active = String(value).toLowerCase() === s.hex.toLowerCase();
          return (
            <button
              key={s.hex}
              id={`${prefixId}-${s.hex.replace("#", "")}`}
              type="button"
              className={`pm-swatch ${active ? "active" : ""}`}
              style={{ backgroundColor: s.hex }}
              title={s.name}
              aria-label={`${label}: ${s.name}`}
              onClick={() => onChange(s.hex)}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function ParamakerPanel({
  mode, // "selected" | "template"
  item, // house or element data object
  kind, // "house" | "element"
  waterDepth = 0,
  sandboxMode = true,
  budget = 0,
  onUpdate,
  onRotate,
  onClone,
  onDemolish,
  onClose,
}) {
  if (!item) return null;

  if (kind === "house") {
    const spec = BUILDING_CATALOG[item.style] || BUILDING_CATALOG.house;
    const clearance = 0.08 + (item.stilts || 0) * 0.3;
    const boatBonus = item.addons?.includes("boat") ? 0.25 : 0;
    const safeMax = clearance + boatBonus;
    const isFlooded = mode === "selected" && waterDepth > safeMax;
    const isProtected = mode === "selected" && !isFlooded && waterDepth > 0.08;
    const statusText = isFlooded
      ? `Flooded (${waterDepth.toFixed(2)}m)`
      : isProtected
      ? `Stilts Protecting (${waterDepth.toFixed(2)}m)`
      : "Dry & Safe";
    const statusColor = isFlooded ? "#D9442B" : isProtected ? "#D98A16" : "#5B8C3A";

    const toggleAddon = (addonId, addonCost) => {
      const has = (item.addons || []).includes(addonId);
      if (!has && mode === "selected" && !sandboxMode && budget < addonCost) return;
      const nextAddons = has
        ? (item.addons || []).filter((a) => a !== addonId)
        : [...(item.addons || []), addonId];
      onUpdate({ addons: nextAddons }, has ? 0 : mode === "selected" ? addonCost : 0);
    };

    return (
      <aside id="paramaker-panel" className="hud-card hud-interactive paramaker-panel">
        <div className="pm-header">
          <div>
            <div className="pm-kicker">
              <Icons.Sliders style={{ width: 12, height: 12 }} />
              {mode === "selected" ? "PARAMAKER · INSPECTOR" : "PRE-BUILD DESIGNER"}
            </div>
            <h2 className="pm-title">{mode === "selected" ? item.name : spec.label}</h2>
          </div>
          <button
            id="paramaker-close-btn"
            type="button"
            className="pm-icon-btn"
            onClick={onClose}
            aria-label="Close Paramaker"
          >
            <Icons.X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        {mode === "selected" && (
          <>
            <div className="pm-status-strip" style={{ borderColor: `${statusColor}40`, background: `${statusColor}14` }}>
              <span className="pm-status-dot" style={{ background: statusColor }} />
              <span style={{ color: statusColor, fontWeight: 700, fontSize: 12 }}>{statusText}</span>
              <span className="pm-clearance-tag">Safe ≤ {safeMax.toFixed(2)}m</span>
            </div>

            <div className="pm-field">
              <label className="pm-label" htmlFor="pm-house-name">Building Name</label>
              <input
                id="pm-house-name"
                type="text"
                className="pm-input"
                value={item.name || ""}
                maxLength={32}
                onChange={(e) => onUpdate({ name: e.target.value })}
              />
            </div>

            <div className="pm-action-bar">
              <button id="pm-rotate-ccw" type="button" className="pm-chip-btn" onClick={() => onRotate(-45)} title="Rotate -45°">
                <Icons.RotateCcw style={{ width: 13, height: 13 }} /> -45°
              </button>
              <button id="pm-rotate-cw" type="button" className="pm-chip-btn" onClick={() => onRotate(45)} title="Rotate +45° (R)">
                <Icons.RotateCw style={{ width: 13, height: 13 }} /> +45°
              </button>
              <button id="pm-clone-btn" type="button" className="pm-chip-btn" onClick={onClone} title="Place another copy with this style">
                <Icons.Copy style={{ width: 13, height: 13 }} /> Clone
              </button>
              <button id="pm-demolish-btn" type="button" className="pm-chip-btn danger" onClick={onDemolish} title="Demolish (Delete)">
                <Icons.Trash style={{ width: 13, height: 13 }} />
              </button>
            </div>
          </>
        )}

        <div className="pm-scroll">
          <div className="pm-field">
            <div className="pm-label-row">
              <span className="pm-label">Orientation</span>
              <span className="pm-hint">{Math.round(((item.rotation || 0) % 360 + 360) % 360)}° · Key R</span>
            </div>
            <input
              id="pm-rotation-slider"
              type="range"
              min="0"
              max="355"
              step="5"
              value={((item.rotation || 0) % 360 + 360) % 360}
              onChange={(e) => onUpdate({ rotation: +e.target.value })}
              className="cozy-slider pm-slider"
            />
          </div>

          <div className="pm-field">
            <span className="pm-label">Building Style</span>
            <div className="pm-grid-4">
              {Object.values(BUILDING_CATALOG).map((b) => (
                <button
                  key={b.id}
                  id={`pm-style-${b.id}`}
                  type="button"
                  className={`pm-seg-btn ${item.style === b.id ? "active" : ""}`}
                  onClick={() => onUpdate({ style: b.id })}
                >
                  {b.short}
                </button>
              ))}
            </div>
          </div>

          <div className="pm-field">
            <div className="pm-label-row">
              <span className="pm-label">Flood Stilts / Elevation</span>
              <span className="pm-hint">Water passes under</span>
            </div>
            <div className="pm-grid-4">
              {STILT_OPTIONS.map((st) => (
                <button
                  key={st.value}
                  id={`pm-stilt-${st.value}`}
                  type="button"
                  className={`pm-seg-btn stacked ${item.stilts === st.value ? "active" : ""}`}
                  onClick={() => onUpdate({ stilts: st.value })}
                >
                  <strong>{st.label}</strong>
                  <small>{st.sub}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="pm-field">
            <div className="pm-label-row">
              <span className="pm-label">Stories / Floors</span>
              <span className="pm-hint">{item.floors}F</span>
            </div>
            <div className="pm-grid-4">
              {[1, 2, 3, 4].map((f) => (
                <button
                  key={f}
                  id={`pm-floor-${f}`}
                  type="button"
                  className={`pm-seg-btn ${item.floors === f ? "active" : ""}`}
                  onClick={() => onUpdate({ floors: f })}
                >
                  {f}F
                </button>
              ))}
            </div>
          </div>

          <div className="pm-field">
            <div className="pm-label-row">
              <span className="pm-label">Footprint Width</span>
              <span className="pm-hint">{Number(item.widthScale || 1).toFixed(2)}×</span>
            </div>
            <input
              id="pm-width-slider"
              type="range"
              min="0.8"
              max="1.35"
              step="0.05"
              value={item.widthScale || 1}
              onChange={(e) => onUpdate({ widthScale: +e.target.value })}
              className="cozy-slider pm-slider"
            />
          </div>

          <div className="pm-field">
            <span className="pm-label">Roof Silhouette</span>
            <div className="pm-grid-4">
              {ROOF_STYLES.map((rs) => (
                <button
                  key={rs.id}
                  id={`pm-roof-${rs.id}`}
                  type="button"
                  className={`pm-seg-btn ${item.roofStyle === rs.id ? "active" : ""}`}
                  onClick={() => onUpdate({ roofStyle: rs.id })}
                >
                  {rs.label}
                </button>
              ))}
            </div>
          </div>

          <SwatchRow
            label="Walls"
            swatches={WALL_SWATCHES}
            value={item.wallColor}
            onChange={(hex) => onUpdate({ wallColor: hex })}
            prefixId="pm-wall"
          />
          <SwatchRow
            label="Roof"
            swatches={ROOF_SWATCHES}
            value={item.roofColor}
            onChange={(hex) => onUpdate({ roofColor: hex })}
            prefixId="pm-roofcol"
          />
          <SwatchRow
            label="Trim & Awning"
            swatches={ACCENT_SWATCHES}
            value={item.accentColor}
            onChange={(hex) => onUpdate({ accentColor: hex })}
            prefixId="pm-accent"
          />

          <div className="pm-field">
            <span className="pm-label">Functional Add-ons</span>
            <div className="pm-addons">
              {BUILDING_ADDONS.map((ad) => {
                const active = (item.addons || []).includes(ad.id);
                const cantAfford = !active && mode === "selected" && !sandboxMode && budget < ad.cost;
                return (
                  <button
                    key={ad.id}
                    id={`pm-addon-${ad.id}`}
                    type="button"
                    className={`pm-addon-chip ${active ? "active" : ""}`}
                    disabled={cantAfford}
                    title={ad.desc}
                    onClick={() => toggleAddon(ad.id, ad.cost)}
                  >
                    <span>{ad.label}</span>
                    {!sandboxMode && !active && <small>₱{ad.cost}</small>}
                    {active && <small>ON</small>}
                  </button>
                );
              })}
            </div>
          </div>

          {mode === "template" && (
            <p className="pm-footer-tip">Click dry ground on the map to place. Press R to rotate before placing.</p>
          )}
        </div>
      </aside>
    );
  }

  // Flood-Defense & Civic Element Inspector / Pre-Build Designer
  const spec = ELEMENT_CATALOG[item.kind] || ELEMENT_CATALOG.seawall;
  const swatchPool = item.kind === "court" ? COURT_SWATCHES : ACCENT_SWATCHES;

  return (
    <aside id="paramaker-panel" className="hud-card hud-interactive paramaker-panel">
      <div className="pm-header">
        <div>
          <div className="pm-kicker">
            <Icons.Shield style={{ width: 12, height: 12 }} />
            {mode === "selected" ? "DEFENSE & PROP INSPECTOR" : "PRE-BUILD ELEMENT"}
          </div>
          <h2 className="pm-title">{spec.label}</h2>
        </div>
        <button
          id="paramaker-close-btn"
          type="button"
          className="pm-icon-btn"
          onClick={onClose}
          aria-label="Close Inspector"
        >
          <Icons.X style={{ width: 14, height: 14 }} />
        </button>
      </div>

      <div className="pm-status-strip" style={{ borderColor: "#3BA99C44", background: "#3BA99C14" }}>
        <Icons.Shield style={{ width: 13, height: 13, color: "#3BA99C" }} />
        <span style={{ color: "#276E65", fontWeight: 700, fontSize: 12 }}>{spec.readout(item)}</span>
      </div>

      {mode === "selected" && (
        <div className="pm-action-bar">
          <button id="pm-rotate-ccw" type="button" className="pm-chip-btn" onClick={() => onRotate(-45)}>
            <Icons.RotateCcw style={{ width: 13, height: 13 }} /> -45°
          </button>
          <button id="pm-rotate-cw" type="button" className="pm-chip-btn" onClick={() => onRotate(45)}>
            <Icons.RotateCw style={{ width: 13, height: 13 }} /> +45°
          </button>
          <button id="pm-clone-btn" type="button" className="pm-chip-btn" onClick={onClone}>
            <Icons.Copy style={{ width: 13, height: 13 }} /> Clone
          </button>
          <button id="pm-demolish-btn" type="button" className="pm-chip-btn danger" onClick={onDemolish}>
            <Icons.Trash style={{ width: 13, height: 13 }} />
          </button>
        </div>
      )}

      <div className="pm-scroll">
        <div className="pm-field">
          <div className="pm-label-row">
            <span className="pm-label">Orientation</span>
            <span className="pm-hint">{Math.round(((item.rotation || 0) % 360 + 360) % 360)}° · Key R</span>
          </div>
          <input
            id="pm-rotation-slider"
            type="range"
            min="0"
            max="355"
            step="5"
            value={((item.rotation || 0) % 360 + 360) % 360}
            onChange={(e) => onUpdate({ rotation: +e.target.value })}
            className="cozy-slider pm-slider"
          />
        </div>

        <div className="pm-field">
          <span className="pm-label">Reinforcement Tier</span>
          <div className="pm-grid-3">
            {[1, 2, 3].map((t) => (
              <button
                key={t}
                id={`pm-tier-${t}`}
                type="button"
                className={`pm-seg-btn ${item.tier === t ? "active" : ""}`}
                onClick={() => onUpdate({ tier: t })}
              >
                Tier {t}
              </button>
            ))}
          </div>
        </div>

        {(item.kind === "seawall" || item.kind === "footbridge" || item.kind === "rain_garden") && (
          <div className="pm-field">
            <span className="pm-label">Span / Width</span>
            <div className="pm-grid-3">
              {[1, 2, 3].map((l) => (
                <button
                  key={l}
                  id={`pm-len-${l}`}
                  type="button"
                  className={`pm-seg-btn ${item.lengthScale === l ? "active" : ""}`}
                  onClick={() => onUpdate({ lengthScale: l })}
                >
                  {l === 1 ? "Short" : l === 2 ? "Medium" : "Long"}
                </button>
              ))}
            </div>
          </div>
        )}

        {spec.variants.length > 1 && (
          <div className="pm-field">
            <span className="pm-label">Material / Build</span>
            <div className="pm-grid-3">
              {spec.variants.map((v) => (
                <button
                  key={v.id}
                  id={`pm-variant-${v.id}`}
                  type="button"
                  className={`pm-seg-btn ${item.variant === v.id ? "active" : ""}`}
                  onClick={() => onUpdate({ variant: v.id })}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <SwatchRow
          label={item.kind === "court" ? "Court Surface" : "Accent Color"}
          swatches={swatchPool}
          value={item.color}
          onChange={(hex) => onUpdate({ color: hex })}
          prefixId="pm-elemcol"
        />

        {mode === "template" && (
          <p className="pm-footer-tip">
            {spec.allowWater ? "Can be placed on shore or shallow water." : "Place on dry ground."} Press R to rotate.
          </p>
        )}
      </div>
    </aside>
  );
}
