import React, { useState, useRef, useEffect, useCallback } from "react";
import { Icons } from "./Icons";
import {
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  WALL_SWATCHES,
  ROOF_SWATCHES,
  ACCENT_SWATCHES,
  COURT_SWATCHES,
  ROOF_STYLES,
  BALCONY_STYLES,
  STILT_OPTIONS,
  BUILDING_ADDONS,
  COLOR_PRESETS,
  getDefaultHouseName,
  UPGRADE_COSTS,
} from "../barangayData";
import { sound } from "../audio";
import { getItemFootprint } from "../placementUtils";

// ── Color Conversion Helpers for the HSL Color Wheel ─────────
function hexToHsl(hex) {
  const clean = String(hex || "#F3E8D6").replace("#", "");
  if (clean.length !== 6) return { h: 35, s: 0.45, l: 0.85 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h, s, l };
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toByte = (v) =>
    Math.max(0, Math.min(255, Math.round((v + m) * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

function normalizeHex(raw) {
  const s = String(raw || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s.toUpperCase()}`;
  return null;
}

function ColorWheelEditor({
  color,
  swatches,
  swatchPrefix,
  label,
  recentColors,
  onPickColor,
}) {
  const canvasRef = useRef(null);
  const draggingRef = useRef(false);
  const hsl = hexToHsl(color);
  const [hexDraft, setHexDraft] = useState(String(color || "#F3E8D6").toUpperCase());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHexDraft(String(color || "#F3E8D6").toUpperCase());
  }, [color]);

  // Paint HSL disc onto 132x132 canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 132;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const r = size / 2;
    const light = Math.max(0.18, Math.min(0.88, hsl.l));

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - r;
        const dy = y - r;
        const dist = Math.hypot(dx, dy);
        const idx = (y * size + x) * 4;
        if (dist > r - 1) {
          data[idx + 3] = 0;
          continue;
        }
        const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const sat = Math.min(1, dist / (r - 1));
        const hex = hslToHex(angle, sat, light);
        data[idx] = parseInt(hex.slice(1, 3), 16);
        data[idx + 1] = parseInt(hex.slice(3, 5), 16);
        data[idx + 2] = parseInt(hex.slice(5, 7), 16);
        data[idx + 3] = dist > r - 2.2 ? Math.round((r - 1 - dist) * 210) : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [Math.round(hsl.l * 20)]);

  const pickAtEvent = useCallback(
    (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = e.clientX - rect.left - cx;
      const dy = e.clientY - rect.top - cy;
      const dist = Math.min(cx - 2, Math.hypot(dx, dy));
      const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const sat = dist / (cx - 2);
      const nextHex = hslToHex(angle, sat, Math.max(0.18, Math.min(0.88, hsl.l)));
      onPickColor(nextHex);
    },
    [hsl.l, onPickColor]
  );

  const markerRad = (hsl.h * Math.PI) / 180;
  const markerDist = Math.min(1, hsl.s) * 63;
  const markerX = 66 + Math.cos(markerRad) * markerDist;
  const markerY = 66 + Math.sin(markerRad) * markerDist;
  const pureHueHex = hslToHex(hsl.h, Math.max(0.45, hsl.s), 0.55);

  const commitHex = (raw) => {
    setHexDraft(raw);
    const valid = normalizeHex(raw);
    if (valid) onPickColor(valid);
  };

  const copyHex = () => {
    navigator.clipboard?.writeText(String(color).toUpperCase());
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="cw-wrap">
      <div className="cw-disc-row">
        <div
          className="cw-disc-box"
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            pickAtEvent(e);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) pickAtEvent(e);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
        >
          <canvas ref={canvasRef} width={132} height={132} className="cw-canvas" />
          <span
            className="cw-marker"
            style={{
              left: `${markerX}px`,
              top: `${markerY}px`,
              backgroundColor: color,
            }}
          />
        </div>

        <div className="cw-side">
          <div className="pm-label">{label}</div>
          <div className="cw-hex-row">
            <span className="cw-live-chip" style={{ backgroundColor: color }} />
            <input
              id="pm-hex-input"
              type="text"
              className="pm-input cw-hex-input"
              value={hexDraft}
              maxLength={7}
              onChange={(e) => commitHex(e.target.value)}
              aria-label="Hex color code"
            />
            <button
              id="pm-hex-copy"
              type="button"
              className="pm-icon-btn sm"
              onClick={copyHex}
              title="Copy color code"
            >
              {copied ? <Icons.Check style={{ width: 12, height: 12 }} /> : <Icons.Copy style={{ width: 12, height: 12 }} />}
            </button>
          </div>

          <div className="pm-label-row" style={{ marginTop: 4 }}>
            <span className="pm-hint">Shade / Lightness</span>
            <span className="pm-hint">{Math.round(hsl.l * 100)}%</span>
          </div>
          <input
            id="pm-lightness-slider"
            type="range"
            min="0.18"
            max="0.88"
            step="0.02"
            value={Math.max(0.18, Math.min(0.88, hsl.l))}
            onChange={(e) => onPickColor(hslToHex(hsl.h, hsl.s, +e.target.value))}
            className="cw-light-slider"
            style={{
              background: `linear-gradient(90deg, #2D231E 0%, ${pureHueHex} 52%, #FAF5EC 100%)`,
            }}
          />
        </div>
      </div>

      <div className="pm-field">
        <span className="pm-hint">Barangay Palette</span>
        <div className="pm-swatches">
          {swatches.map((s) => {
            const active = String(color).toLowerCase() === s.hex.toLowerCase();
            return (
              <button
                key={s.hex}
                id={`${swatchPrefix}-${s.hex.replace("#", "")}`}
                type="button"
                className={`pm-swatch ${active ? "active" : ""}`}
                style={{ backgroundColor: s.hex }}
                title={s.name}
                aria-label={`${label}: ${s.name}`}
                onClick={() => onPickColor(s.hex)}
              />
            );
          })}
        </div>
      </div>

      {recentColors.length > 0 && (
        <div className="pm-field">
          <span className="pm-hint">Recent Shades</span>
          <div className="pm-swatches">
            {recentColors.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`pm-swatch sm ${String(color).toUpperCase() === hex ? "active" : ""}`}
                style={{ backgroundColor: hex }}
                title={hex}
                onClick={() => onPickColor(hex)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(function DesignStudioPanel({
  mode, // "selected" | "template"
  item,
  kind, // "house" | "element"
  waterDepth = 0,
  sandboxMode = true,
  budget = 0,
  houseBoost = null,
  onUpgrade = null,
  onUpdate,
  onRotate,
  onClone,
  onSaveBlueprint,
  onDemolish,
  onClose,
}) {
  const [pmTab, setPmTab] = useState("shape"); // shape | colors | details
  const [colorChannel, setColorChannel] = useState("wall"); // wall | roof | accent
  const [recentColors, setRecentColors] = useState([]);

  const recordRecent = useCallback((hex) => {
    const up = String(hex).toUpperCase();
    setRecentColors((prev) => [up, ...prev.filter((c) => c !== up)].slice(0, 6));
  }, []);

  if (!item) return null;

  if (kind === "house") {
    const spec = BUILDING_CATALOG[item.style] || BUILDING_CATALOG.house;
    const clearance = 0.08 + (item.stilts || 0) * 0.3;
    const boatBonus = item.addons?.includes("boat") ? 0.25 : 0;
    const safeMax = clearance + boatBonus;
    const isFlooded = mode === "selected" && waterDepth > safeMax;
    const isProtected = mode === "selected" && !isFlooded && waterDepth > 0.08;
    const statusText = isFlooded
      ? `Flooded · ${waterDepth.toFixed(2)}m`
      : isProtected
      ? `Stilts Holding · ${waterDepth.toFixed(2)}m`
      : "Dry & Safe";
    const statusColor = isFlooded ? "#D9533D" : isProtected ? "#C98718" : "#558B58";

    const toggleAddon = (addonId, addonCost) => {
      const has = (item.addons || []).includes(addonId);
      if (!has && mode === "selected" && !sandboxMode && budget < addonCost) return;
      const nextAddons = has
        ? (item.addons || []).filter((a) => a !== addonId)
        : [...(item.addons || []), addonId];
      onUpdate({ addons: nextAddons });
    };

    const chanConfig =
      colorChannel === "roof"
        ? { key: "roofColor", label: "Roof Finish", val: item.roofColor, swatches: ROOF_SWATCHES, prefix: "pm-roofcol" }
        : colorChannel === "accent"
        ? { key: "accentColor", label: "Shutters & Trim", val: item.accentColor, swatches: ACCENT_SWATCHES, prefix: "pm-accent" }
        : { key: "wallColor", label: "Wall Plaster", val: item.wallColor, swatches: WALL_SWATCHES, prefix: "pm-wall" };

    const houseFp = getItemFootprint("house", item);

    return (
      <aside id="design-studio-panel" className="para-card hud-interactive design-studio-panel">
        <div className="pm-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="pm-kicker">
              <Icons.Palette style={{ width: 11, height: 11 }} />
              {mode === "selected" ? "DESIGN STUDIO" : "PRE-BUILD STYLE"}
              <span className="pm-size-pill">{houseFp.sizeLabel} tiles</span>
            </div>
            {mode === "selected" ? (
              <input
                id="pm-house-name"
                type="text"
                className="pm-title-input"
                value={item.name ?? ""}
                placeholder={spec.label}
                maxLength={32}
                aria-label="Building Name"
                onChange={(e) => onUpdate({ name: e.target.value })}
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    onUpdate({ name: getDefaultHouseName(item.style, 0, item.id) });
                  }
                }}
              />
            ) : (
              <h2 className="pm-title">{item.name || spec.label}</h2>
            )}
          </div>
          <button
            id="design-studio-close-btn"
            type="button"
            className="pm-icon-btn"
            onClick={onClose}
            aria-label="Close Design Studio"
          >
            <Icons.X style={{ width: 14, height: 14 }} />
          </button>
        </div>

        {mode === "selected" && (
          <div className="pm-meta-row">
            <span className="pm-status-pill" style={{ color: statusColor, background: `${statusColor}18`, borderColor: `${statusColor}44` }}>
              <span className="pm-status-dot" style={{ background: statusColor }} />
              {statusText}
            </span>
            <span className="pm-clearance-tag">Safe ≤ {safeMax.toFixed(2)}m</span>
          </div>
        )}

        {mode === "selected" && (() => {
          const lv = Math.max(1, Math.min(5, item.upgradeLevel || 1));
          const nextCost = UPGRADE_COSTS[lv] || 2200;
          const cantAfford = !sandboxMode && budget < nextCost;
          return (
            <div className="pm-upgrade-bar">
              <div className="pm-upgrade-meta">
                <span className="pm-lv-pill">Lv.{lv}/5</span>
                {lv >= 5 && (
                  <span className="pm-epic-badge">
                    <Icons.Star style={{ width: 10, height: 10 }} />
                    EPIC
                  </span>
                )}
                {houseBoost?.totalPct > 0 && (
                  <span className="pm-boost-chip">+{houseBoost.totalPct}% boost</span>
                )}
              </div>
              {lv < 5 && onUpgrade && (
                <button
                  id="pm-upgrade-btn"
                  type="button"
                  className="pm-upgrade-btn"
                  disabled={cantAfford}
                  onClick={() => onUpgrade(item.id, nextCost)}
                  title={`Upgrade to Lv.${lv + 1}`}
                >
                  <Icons.ArrowUpCircle style={{ width: 12, height: 12 }} />
                  Upgrade · {!sandboxMode ? `₱${nextCost}` : "Free"}
                </button>
              )}
            </div>
          );
        })()}

        {mode === "selected" && (
          <div className="pm-action-bar five-col">
            <button id="pm-rotate-ccw" type="button" className="pm-chip-btn" onClick={() => onRotate(-45)} title="Rotate -45°">
              <Icons.RotateCcw style={{ width: 12, height: 12 }} /> -45°
            </button>
            <button id="pm-rotate-cw" type="button" className="pm-chip-btn" onClick={() => onRotate(45)} title="Rotate +45° (R)">
              <Icons.RotateCw style={{ width: 12, height: 12 }} /> +45°
            </button>
            <button id="pm-clone-btn" type="button" className="pm-chip-btn" onClick={onClone} title="Eyedropper / Clone Style (I)">
              <Icons.Pipette style={{ width: 12, height: 12 }} /> Clone
            </button>
            <button id="pm-save-blueprint" type="button" className="pm-chip-btn" onClick={onSaveBlueprint} title="Save as reusable Blueprint">
              <Icons.Bookmark style={{ width: 12, height: 12 }} /> Save
            </button>
            <button id="pm-demolish-btn" type="button" className="pm-chip-btn danger" onClick={onDemolish} title="Demolish (Delete)">
              <Icons.Trash style={{ width: 12, height: 12 }} />
            </button>
          </div>
        )}

        {/* 3 Clean Design Studio Inspector Tabs */}
        <div className="pm-tab-row" role="tablist">
          <button
            id="pm-tab-shape"
            type="button"
            className={`pm-tab-btn ${pmTab === "shape" ? "active" : ""}`}
            onClick={() => setPmTab("shape")}
          >
            Shape
          </button>
          <button
            id="pm-tab-colors"
            type="button"
            className={`pm-tab-btn ${pmTab === "colors" ? "active" : ""}`}
            onClick={() => setPmTab("colors")}
          >
            Colors
          </button>
          <button
            id="pm-tab-details"
            type="button"
            className={`pm-tab-btn ${pmTab === "details" ? "active" : ""}`}
            onClick={() => setPmTab("details")}
          >
            Details
          </button>
        </div>

        <div className="pm-scroll">
          {pmTab === "shape" && (
            <>
              <div className="pm-field">
                <span className="pm-label">Archetype</span>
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
                  <span className="pm-label">Flood Stilts</span>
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
                  <span className="pm-label">Stories</span>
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
                  <span className="pm-label">Balcony &amp; Veranda</span>
                  <span className="pm-hint">{item.floors === 1 ? "Porch on 1F" : "All upper floors"}</span>
                </div>
                <div className="pm-grid-4">
                  {BALCONY_STYLES.map((bs) => (
                    <button
                      key={bs.id}
                      id={`pm-balcony-${bs.id}`}
                      type="button"
                      className={`pm-seg-btn ${(item.balconyStyle || "none") === bs.id ? "active" : ""}`}
                      onClick={() => onUpdate({ balconyStyle: bs.id })}
                    >
                      {bs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pm-field">
                <span className="pm-label">Roof Silhouette</span>
                <div className="pm-grid-3">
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

              <div className="pm-field">
                <div className="pm-label-row">
                  <span className="pm-label">Footprint Width</span>
                  <span className="pm-hint">{houseFp.sizeLabel} tiles · {Number(item.widthScale || 1).toFixed(2)}×</span>
                </div>
                <input
                  id="pm-width-slider"
                  type="range"
                  min="0.8"
                  max="1.35"
                  step="0.05"
                  value={item.widthScale || 1}
                  onChange={(e) => onUpdate({ widthScale: +e.target.value })}
                  className="para-slider pm-slider"
                />
              </div>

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
                  className="para-slider pm-slider"
                />
              </div>
            </>
          )}

          {pmTab === "colors" && (
            <>
              <div className="pm-preset-row">
                {COLOR_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    id={`pm-preset-${pr.id}`}
                    type="button"
                    className="pm-preset-pill"
                    onClick={() => {
                      onUpdate({
                        wallColor: pr.wallColor,
                        roofColor: pr.roofColor,
                        accentColor: pr.accentColor,
                      });
                      sound.playUiTick();
                    }}
                    title={`Apply ${pr.label} color theme`}
                  >
                    <span className="pm-preset-dots">
                      <i style={{ background: pr.wallColor }} />
                      <i style={{ background: pr.roofColor }} />
                      <i style={{ background: pr.accentColor }} />
                    </span>
                    {pr.label}
                  </button>
                ))}
                <button
                  id="pm-shuffle-colors"
                  type="button"
                  className="pm-icon-btn sm"
                  title="Shuffle harmonious pastel palette"
                  onClick={() => {
                    const w = WALL_SWATCHES[Math.floor(Math.random() * WALL_SWATCHES.length)].hex;
                    const r = ROOF_SWATCHES[Math.floor(Math.random() * ROOF_SWATCHES.length)].hex;
                    const a = ACCENT_SWATCHES[Math.floor(Math.random() * ACCENT_SWATCHES.length)].hex;
                    onUpdate({ wallColor: w, roofColor: r, accentColor: a });
                    sound.playUiTick();
                  }}
                >
                  <Icons.Shuffle style={{ width: 12, height: 12 }} />
                </button>
              </div>

              <div className="pm-grid-3">
                <button
                  id="pm-chan-wall"
                  type="button"
                  className={`pm-chan-btn ${colorChannel === "wall" ? "active" : ""}`}
                  onClick={() => setColorChannel("wall")}
                >
                  <span className="pm-chan-dot" style={{ backgroundColor: item.wallColor }} />
                  Walls
                </button>
                <button
                  id="pm-chan-roof"
                  type="button"
                  className={`pm-chan-btn ${colorChannel === "roof" ? "active" : ""}`}
                  onClick={() => setColorChannel("roof")}
                >
                  <span className="pm-chan-dot" style={{ backgroundColor: item.roofColor }} />
                  Roof
                </button>
                <button
                  id="pm-chan-accent"
                  type="button"
                  className={`pm-chan-btn ${colorChannel === "accent" ? "active" : ""}`}
                  onClick={() => setColorChannel("accent")}
                >
                  <span className="pm-chan-dot" style={{ backgroundColor: item.accentColor }} />
                  Trim
                </button>
              </div>

              <ColorWheelEditor
                color={chanConfig.val}
                swatches={chanConfig.swatches}
                swatchPrefix={chanConfig.prefix}
                label={chanConfig.label}
                recentColors={recentColors}
                onPickColor={(hex) => {
                  recordRecent(hex);
                  onUpdate({ [chanConfig.key]: hex });
                }}
              />
            </>
          )}

          {pmTab === "details" && (
            <div className="pm-addon-list">
              {BUILDING_ADDONS.map((ad) => {
                const active = (item.addons || []).includes(ad.id);
                const cantAfford = !active && mode === "selected" && !sandboxMode && budget < ad.cost;
                return (
                  <button
                    key={ad.id}
                    id={`pm-addon-${ad.id}`}
                    type="button"
                    className={`pm-addon-row ${active ? "active" : ""}`}
                    disabled={cantAfford}
                    onClick={() => toggleAddon(ad.id, ad.cost)}
                  >
                    <div style={{ textAlign: "left" }}>
                      <div className="pm-addon-name">{ad.label}</div>
                      <div className="pm-addon-desc">{ad.desc}</div>
                    </div>
                    <span className="pm-addon-pill">
                      {active ? "ON" : !sandboxMode ? `₱${ad.cost}` : "ADD"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {mode === "template" && (
            <p className="pm-footer-tip">Click dry ground to place · Press <strong>R</strong> to rotate.</p>
          )}
        </div>
      </aside>
    );
  }

  // Flood-Defense & Civic Element Inspector / Pre-Build Designer
  const spec = ELEMENT_CATALOG[item.kind] || ELEMENT_CATALOG.seawall;
  const elemFp = getItemFootprint("element", item);
  const swatchPool = item.kind === "court" ? COURT_SWATCHES : ACCENT_SWATCHES;

  return (
    <aside id="design-studio-panel" className="para-card hud-interactive design-studio-panel">
      <div className="pm-header">
        <div>
          <div className="pm-kicker">
            <Icons.Shield style={{ width: 11, height: 11 }} />
            {mode === "selected" ? "DEFENSE INSPECTOR" : "PRE-BUILD PROP"}
            <span className="pm-size-pill">{elemFp.sizeLabel} tiles</span>
          </div>
          <h2 className="pm-title">{spec.label}</h2>
        </div>
        <button
          id="design-studio-close-btn"
          type="button"
          className="pm-icon-btn"
          onClick={onClose}
          aria-label="Close Inspector"
        >
          <Icons.X style={{ width: 14, height: 14 }} />
        </button>
      </div>

      <div className="pm-meta-row">
        <span className="pm-status-pill" style={{ color: "#2D7A73", background: "#5AA8A41C", borderColor: "#5AA8A44D" }}>
          {spec.readout(item)}
        </span>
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
            <Icons.Pipette style={{ width: 13, height: 13 }} /> Clone
          </button>
          <button id="pm-demolish-btn" type="button" className="pm-chip-btn danger" onClick={onDemolish}>
            <Icons.Trash style={{ width: 13, height: 13 }} />
          </button>
        </div>
      )}

      <div className="pm-scroll">
        {item.kind === "floodgate" && (
          <button
            id="pm-gate-toggle"
            type="button"
            className={`pm-gate-btn ${item.gateOpen ? "open" : ""}`}
            onClick={() => {
              const nextOpen = !item.gateOpen;
              onUpdate({ gateOpen: nextOpen });
              sound.playGateToggle(nextOpen);
            }}
          >
            {item.gateOpen ? <Icons.Unlock style={{ width: 14, height: 14 }} /> : <Icons.Lock style={{ width: 14, height: 14 }} />}
            {item.gateOpen ? "OPEN — Draining Canal" : "CLOSED — Blocking Surge"}
          </button>
        )}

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

        {(item.kind === "seawall" ||
          item.kind === "footbridge" ||
          item.kind === "rain_garden" ||
          item.kind === "floodgate" ||
          item.kind === "fiesta_arch" ||
          item.kind === "rescue_dock" ||
          item.kind === "retention_pond" ||
          item.kind === "spillway" ||
          item.kind === "boardwalk_pier") && (
          <div className="pm-field">
            <div className="pm-label-row">
              <span className="pm-label">Span / Width</span>
              <span className="pm-hint">{elemFp.sizeLabel} tiles</span>
            </div>
            <div className="pm-grid-3">
              {[1, 2, 3].map((l) => {
                const segFp = getItemFootprint("element", { ...item, lengthScale: l });
                return (
                  <button
                    key={l}
                    id={`pm-len-${l}`}
                    type="button"
                    className={`pm-seg-btn ${item.lengthScale === l ? "active" : ""}`}
                    onClick={() => onUpdate({ lengthScale: l })}
                  >
                    {l === 1 ? "Short" : l === 2 ? "Med" : "Long"} · {segFp.sizeLabel}
                  </button>
                );
              })}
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
            className="para-slider pm-slider"
          />
        </div>

        <ColorWheelEditor
          color={item.color || "#5AA8A4"}
          swatches={swatchPool}
          swatchPrefix="pm-elemcol"
          label={item.kind === "court" ? "Court Surface" : "Accent Color"}
          recentColors={recentColors}
          onPickColor={(hex) => {
            recordRecent(hex);
            onUpdate({ color: hex });
          }}
        />
      </div>
    </aside>
  );
});
