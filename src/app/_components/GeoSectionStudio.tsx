"use client";

import { useMemo, useRef, useState } from "react";

type SoilPattern =
  | "solid"
  | "gravel"
  | "clay bands"
  | "sandy"
  | "rocky"
  | "organic"
  | "silty"
  | "diagonal"
  | "gravelly"
  | "mixed";

type Layer = {
  id: number;
  name: string;
  depth: number;
  color: string;
  hatch: SoilPattern;
  description: string;
};

const SOIL_COLORS = [
  "#a8c5a0",
  "#c8b89a",
  "#a0856a",
  "#6b8e9f",
  "#9a7d6b",
  "#b5a37a",
  "#7a9a8a",
  "#c4a882",
  "#8a9aaa",
  "#d4b896",
] as const;

const SOIL_PATTERNS: readonly SoilPattern[] = [
  "solid",
  "gravel",
  "clay bands",
  "sandy",
  "rocky",
  "organic",
  "silty",
  "diagonal",
  "gravelly",
  "mixed",
] as const;

const PATTERN_LABELS: Record<SoilPattern, string> = {
  solid: "Plein",
  gravel: "Gravier",
  "clay bands": "Bandes d’argile",
  sandy: "Sableux",
  rocky: "Rocheux",
  organic: "Organique",
  silty: "Limoneux",
  diagonal: "Diagonales",
  gravelly: "Graveleux",
  mixed: "Mixte",
};

function clampNumber(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function escSvg(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getHatchDef(hatch: SoilPattern, color: string, id: number) {
  const r = Number.parseInt(color.slice(1, 3), 16);
  const g = Number.parseInt(color.slice(3, 5), 16);
  const b = Number.parseInt(color.slice(5, 7), 16);
  const dk = `rgb(${Math.max(0, r - 50)},${Math.max(0, g - 50)},${Math.max(0, b - 50)})`;
  const pid = `ph${id}`;

  switch (hatch) {
    case "gravel":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="12" height="12"><rect width="12" height="12" fill="${color}"/><circle cx="3" cy="3" r="2" fill="${dk}" opacity=".45"/><circle cx="9" cy="8" r="1.8" fill="${dk}" opacity=".4"/><circle cx="8" cy="2" r="1.3" fill="${dk}" opacity=".3"/></pattern>`;
    case "clay bands":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="10" height="8"><rect width="10" height="8" fill="${color}"/><line x1="0" y1="4" x2="10" y2="4" stroke="${dk}" stroke-width="1.2" opacity=".55"/></pattern>`;
    case "sandy":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="${color}"/><circle cx="1.2" cy="1.2" r=".7" fill="${dk}" opacity=".4"/><circle cx="4.5" cy="3.5" r=".6" fill="${dk}" opacity=".35"/><circle cx="2" cy="5" r=".7" fill="${dk}" opacity=".4"/></pattern>`;
    case "rocky":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="18" height="14"><rect width="18" height="14" fill="${color}"/><polygon points="2,10 7,4 12,10" fill="none" stroke="${dk}" stroke-width=".9" opacity=".5"/><polygon points="11,12 16,6 20,12" fill="none" stroke="${dk}" stroke-width=".9" opacity=".45"/></pattern>`;
    case "organic":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="${color}"/><line x1="0" y1="3" x2="10" y2="3" stroke="${dk}" stroke-width=".7" stroke-dasharray="2.5 2.5" opacity=".55"/><line x1="0" y1="7" x2="10" y2="7" stroke="${dk}" stroke-width=".7" stroke-dasharray="2.5 2.5" opacity=".5"/></pattern>`;
    case "silty":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="${color}"/><line x1="0" y1="0" x2="8" y2="8" stroke="${dk}" stroke-width=".6" opacity=".4"/><line x1="0" y1="4" x2="4" y2="8" stroke="${dk}" stroke-width=".6" opacity=".35"/></pattern>`;
    case "diagonal":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="${color}"/><line x1="0" y1="8" x2="8" y2="0" stroke="${dk}" stroke-width=".8" opacity=".45"/></pattern>`;
    case "gravelly":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="14" height="12"><rect width="14" height="12" fill="${color}"/><ellipse cx="4" cy="5" rx="2.5" ry="1.8" fill="none" stroke="${dk}" stroke-width=".8" opacity=".45"/><ellipse cx="11" cy="9" rx="2" ry="1.5" fill="none" stroke="${dk}" stroke-width=".8" opacity=".4"/></pattern>`;
    case "mixed":
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="${color}"/><line x1="0" y1="0" x2="10" y2="10" stroke="${dk}" stroke-width=".6" opacity=".35"/><circle cx="5" cy="5" r="1.5" fill="${dk}" opacity=".35"/></pattern>`;
    default:
      return `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="1" height="1"><rect width="1" height="1" fill="${color}"/></pattern>`;
  }
}

function buildSectionSvg(options: {
  projName: string;
  boreId: string;
  boreDate: string;
  boreLoc: string;
  totalDepth: number;
  scalePxPerM: number;
  layers: Layer[];
}) {
  const {
    projName,
    boreId,
    boreDate,
    boreLoc,
    totalDepth,
    scalePxPerM,
    layers,
  } = options;

  const padTop = 95;
  const padBot = 50;
  const padLeft = 70;
  const colW = 110;
  const rightInfoW = 230;
  const W = padLeft + colW + rightInfoW + 10;
  const totalH_px = totalDepth * scalePxPerM;
  const svgH = totalH_px + padTop + padBot;

  let defs = "<defs>";
  layers.forEach((l, i) => {
    defs += getHatchDef(l.hatch, l.color, i);
  });
  defs += "</defs>";

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${svgH}" width="${W}" height="${svgH}" font-family="'IBM Plex Sans',sans-serif">`;
  svg += defs;
  svg += `<rect width="${W}" height="${svgH}" fill="#ffffff"/>`;

  svg += `<rect x="0" y="0" width="${W}" height="${padTop - 10}" fill="#f0f4f8"/>`;
  svg += `<line x1="0" y1="${padTop - 10}" x2="${W}" y2="${padTop - 10}" stroke="#b0bfcc" stroke-width="1"/>`;
  svg += `<text x="14" y="26" font-size="15" font-weight="600" fill="#1a2a3a" font-family="'IBM Plex Mono',monospace" letter-spacing=".04em">Coupe de Sondage — ${escSvg(
    boreId || "F1",
  )}</text>`;
  svg += `<text x="14" y="44" font-size="11" fill="#4a5a6a">${escSvg(
    projName || "Projet sans titre",
  )}</text>`;
  if (boreLoc)
    svg += `<text x="14" y="58" font-size="10" fill="#6a7a8a">${escSvg(boreLoc)}</text>`;
  if (boreDate)
    svg += `<text x="${W - 12}" y="44" font-size="10" fill="#8a9ab0" text-anchor="end">${escSvg(
      boreDate,
    )}</text>`;
  svg += `<text x="${W - 12}" y="26" font-size="9" fill="#aab0bc" text-anchor="end" font-style="italic">GeoSection Studio</text>`;

  const depthX = 10;
  const depthW = padLeft - depthX;
  svg += `<rect x="${depthX}" y="${padTop - 10}" width="${depthW}" height="${totalH_px + 10}" fill="#f8fafb"/>`;
  svg += `<text x="${depthX + depthW / 2}" y="${padTop + 10}" font-size="9" fill="#6a7a8a" text-anchor="middle" font-weight="600" font-family="'IBM Plex Mono',monospace">m/TN</text>`;

  svg += `<rect x="${padLeft}" y="${padTop}" width="${colW}" height="${totalH_px}" fill="#f5f6f7"/>`;

  let prevY = padTop;

  layers.forEach((l, i) => {
    const baseD = Math.min(l.depth, totalDepth);
    const layerH_px = baseD * scalePxPerM - (prevY - padTop);
    if (layerH_px <= 0) return;

    svg += `<rect x="${padLeft}" y="${prevY}" width="${colW}" height="${layerH_px}" fill="url(#ph${i})" stroke="#c0ccd8" stroke-width=".5"/>`;

    const midY = prevY + layerH_px / 2;
    const lineEndX = padLeft + colW + 18;
    svg += `<line x1="${padLeft + colW}" y1="${midY}" x2="${lineEndX}" y2="${midY}" stroke="#9aaabb" stroke-width=".8"/>`;
    svg += `<rect x="${lineEndX + 3}" y="${midY - 9}" width="9" height="9" rx="2" fill="${l.color}" stroke="#aabbc8" stroke-width=".5"/>`;
    svg += `<text x="${lineEndX + 16}" y="${midY - 1}" font-size="11" font-weight="500" fill="#1a2a3a">${escSvg(
      l.name,
    )}</text>`;
    if (l.description) {
      svg += `<text x="${lineEndX + 16}" y="${midY + 12}" font-size="9.5" fill="#6a7a8a" font-style="italic">${escSvg(
        l.description,
      )}</text>`;
    }

    prevY += layerH_px;
  });

  if (prevY < padTop + totalH_px) {
    svg += `<rect x="${padLeft}" y="${prevY}" width="${colW}" height="${padTop + totalH_px - prevY}" fill="#e8ecf0" stroke="#c0ccd8" stroke-width=".5" stroke-dasharray="4 3"/>`;
    svg += `<text x="${padLeft + colW / 2}" y="${prevY + 16}" font-size="9" fill="#9aaabb" text-anchor="middle" font-style="italic">refus / fin</text>`;
  }

  const tickStep =
    totalDepth <= 1.5
      ? 0.1
      : totalDepth <= 3
        ? 0.2
        : totalDepth <= 6
          ? 0.5
          : 1.0;
  let d = 0;
  while (d <= totalDepth + 0.001) {
    const ty = padTop + d * scalePxPerM;
    const isZero = Math.abs(d) < 0.001;
    svg += `<line x1="${padLeft}" y1="${ty}" x2="${padLeft + colW}" y2="${ty}" stroke="${isZero ? "#8a9ab0" : "#c8d4df"}" stroke-width="${isZero ? 1 : 0.5}"/>`;
    svg += `<line x1="${depthX + 2}" y1="${ty}" x2="${padLeft - 3}" y2="${ty}" stroke="#b0bcc8" stroke-width=".5"/>`;
    if (isZero) {
      svg += `<text x="${padLeft - 6}" y="${ty + 4}" font-size="9.5" fill="#1a2a3a" text-anchor="end" font-weight="600" font-family="'IBM Plex Mono',monospace">0</text>`;
      svg += `<text x="${depthX + depthW / 2}" y="${ty - 2}" font-size="7.5" fill="#8a9ab0" text-anchor="middle">(TN)</text>`;
    } else {
      svg += `<text x="${padLeft - 6}" y="${ty + 3}" font-size="9" fill="#4a5a6a" text-anchor="end" font-family="'IBM Plex Mono',monospace">-${d.toFixed(
        2,
      )}</text>`;
    }
    d = Math.round((d + tickStep) * 1000) / 1000;
  }

  svg += `<rect x="${padLeft}" y="${padTop}" width="${colW}" height="${totalH_px}" fill="none" stroke="#7a8a9a" stroke-width="1.2"/>`;
  svg += `<line x1="${depthX}" y1="${padTop + totalH_px}" x2="${padLeft + colW}" y2="${padTop + totalH_px}" stroke="#1a2a3a" stroke-width="1.5"/>`;

  svg += `<line x1="0" y1="${svgH - 18}" x2="${W}" y2="${svgH - 18}" stroke="#c8d4df" stroke-width=".5"/>`;
  svg += `<text x="14" y="${svgH - 6}" font-size="8" fill="#aab0bc">Sondage ${escSvg(
    boreId || "F1",
  )} · ${escSvg(projName || "Projet sans titre")} · Profondeur totale : ${totalDepth.toFixed(
    2,
  )} m/TN</text>`;

  svg += "</svg>";
  return svg;
}

function defaultLayers(): Layer[] {
  return [
    {
      id: 1,
      name: "Terre végétale",
      depth: 0.2,
      color: SOIL_COLORS[0],
      hatch: "organic",
      description: "Terre végétale",
    },
    {
      id: 2,
      name: "Limons argileux",
      depth: 0.5,
      color: SOIL_COLORS[1],
      hatch: "silty",
      description: "Limons argileux, brun foncé",
    },
    {
      id: 3,
      name: "Argile marron",
      depth: 0.75,
      color: SOIL_COLORS[2],
      hatch: "clay bands",
      description: "Argile brune",
    },
  ];
}

export default function GeoSectionStudio() {
  const [projName, setProjName] = useState("Projet Résidentiel A");
  const [boreId, setBoreId] = useState("F1");
  const [boreDate, setBoreDate] = useState("25/03/2026");
  const [boreLoc, setBoreLoc] = useState("Rennes, Bretagne");
  const [totalDepth, setTotalDepth] = useState(1.5);
  const [scalePxPerM, setScalePxPerM] = useState(200);

  const [layers, setLayers] = useState<Layer[]>(() => defaultLayers());
  const nextIdRef = useRef(4);
  const [openLayerIds, setOpenLayerIds] = useState<Set<number>>(
    () => new Set(),
  );

  const svgContainerRef = useRef<HTMLDivElement | null>(null);

  const svgMarkup = useMemo(() => {
    if (layers.length === 0) return null;
    return buildSectionSvg({
      projName,
      boreId,
      boreDate,
      boreLoc,
      totalDepth,
      scalePxPerM,
      layers,
    });
  }, [
    boreDate,
    boreId,
    boreLoc,
    layers,
    projName,
    scalePxPerM,
    totalDepth,
  ]);

  function toggleLayer(id: number) {
    setOpenLayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function updateLayer(id: number, patch: Partial<Layer>) {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    );
  }

  function deleteLayer(id: number) {
    setLayers((prev) => prev.filter((l) => l.id !== id));
    setOpenLayerIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function addLayer() {
    setLayers((prev) => {
      if (prev.length >= 10) return prev;
      const id = nextIdRef.current++;
      const previousDepth = prev.length > 0 ? prev[prev.length - 1].depth : 0;
      return [
        ...prev,
        {
          id,
          name: "Nouvelle couche",
          depth: Number.parseFloat((previousDepth + 0.3).toFixed(2)),
          color: SOIL_COLORS[prev.length % SOIL_COLORS.length],
          hatch: "solid",
          description: "",
        },
      ];
    });
  }

  function resetAll() {
    setLayers([]);
    nextIdRef.current = 1;
    setOpenLayerIds(new Set());
  }

  function getSvgEl() {
    return svgContainerRef.current?.querySelector("svg") ?? null;
  }

  function exportSVG() {
    const el = getSvgEl();
    if (!el) {
      alert("Générez d’abord une coupe.");
      return;
    }
    const blob = new Blob([el.outerHTML], {
      type: "image/svg+xml;charset=utf-8",
    });
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `sondage_${boreId || "F1"}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPNG() {
    const el = getSvgEl();
    if (!el) {
      alert("Générez d’abord une coupe.");
      return;
    }
    const vb = el.viewBox.baseVal;
    const canvas = document.createElement("canvas");
    const outputScale = 2;
    canvas.width = vb.width * outputScale;
    canvas.height = vb.height * outputScale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = new Image();
    const svgStr = new XMLSerializer().serializeToString(el);
    const svgData =
      "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(svgStr)));
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `sondage_${boreId || "F1"}.png`;
      a.click();
    };
    img.src = svgData;
  }

  function exportPDF() {
    const el = getSvgEl();
    if (!el) {
      alert("Générez d’abord une coupe.");
      return;
    }
    const vb = el.viewBox.baseVal;
    const svgStr = new XMLSerializer().serializeToString(el);
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:${vb.width}px ${vb.height}px;margin:0}body{margin:0;padding:0}svg{display:block}</style></head><body>${svgStr}</body></html>`;
    const w = window.open("", "_blank");
    if (!w) {
      alert("Autorisez les popups pour imprimer en PDF.");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
    }, 600);
  }

  return (
    <div className="gss-app">
      <div className="gss-sidebar">
        <div className="gss-sidebarHeader">
          <h1>GeoSection Studio</h1>
          <p>Générateur de coupe de sondage pour fondations</p>
        </div>

        <div className="gss-sectionTitle">Informations projet</div>
        <div className="gss-fieldGroup">
          <div style={{ marginBottom: 8 }}>
            <label className="gss-label" htmlFor="proj-name">
              Nom du projet
            </label>
            <input
              id="proj-name"
              className="gss-input"
              type="text"
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Nom du projet"
            />
          </div>
          <div className="gss-fieldRow">
            <div>
              <label className="gss-label" htmlFor="bore-id">
                ID du sondage
              </label>
              <input
                id="bore-id"
                className="gss-input"
                type="text"
                value={boreId}
                onChange={(e) => setBoreId(e.target.value)}
                placeholder="F1"
              />
            </div>
            <div>
              <label className="gss-label" htmlFor="bore-date">
                Date
              </label>
              <input
                id="bore-date"
                className="gss-input"
                type="text"
                value={boreDate}
                onChange={(e) => setBoreDate(e.target.value)}
                placeholder="JJ/MM/AAAA"
              />
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            <label className="gss-label" htmlFor="bore-loc">
              Localisation / Site
            </label>
            <input
              id="bore-loc"
              className="gss-input"
              type="text"
              value={boreLoc}
              onChange={(e) => setBoreLoc(e.target.value)}
              placeholder="Adresse ou référence"
            />
          </div>
        </div>

        <div className="gss-sectionTitle">Paramètres du sondage</div>
        <div className="gss-fieldGroup">
          <div className="gss-fieldRow">
            <div>
              <label className="gss-label" htmlFor="total-depth">
                Profondeur totale (m/TN)
              </label>
              <input
                id="total-depth"
                className="gss-input"
                type="number"
                value={totalDepth}
                step={0.05}
                min={0.5}
                max={20}
                onChange={(e) =>
                  setTotalDepth(
                    clampNumber(Number(e.target.value), 0.5, 20),
                  )
                }
              />
            </div>
            <div>
              <label className="gss-label" htmlFor="scale">
                Échelle (px/m)
              </label>
              <input
                id="scale"
                className="gss-input"
                type="number"
                value={scalePxPerM}
                step={20}
                min={80}
                max={500}
                onChange={(e) =>
                  setScalePxPerM(
                    clampNumber(Number(e.target.value), 80, 500),
                  )
                }
              />
            </div>
          </div>
        </div>

        <div className="gss-sectionTitle">
          Couches de sol
          <span style={{ fontSize: 10, color: "var(--gss-muted)" }}>
            {layers.length} / 10
          </span>
        </div>

        <div className="gss-layersContainer">
          {layers.map((layer, i) => {
            const prevDepth = i === 0 ? 0 : layers[i - 1].depth;
            const minDepth = Number.parseFloat((prevDepth + 0.05).toFixed(2));
            const isOpen = openLayerIds.has(layer.id);
            return (
              <div key={layer.id} className="gss-layerCard">
                <div
                  className="gss-layerHeader"
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleLayer(layer.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleLayer(layer.id);
                    }
                  }}
                >
                  <div
                    className="gss-layerSwatch"
                    style={{ background: layer.color }}
                  />
                  <span className="gss-layerLabel">
                    {layer.name || `Layer ${i + 1}`}
                  </span>
                  <span className="gss-layerDepth">
                    −{layer.depth.toFixed(2)} m/TN
                  </span>
                  <button
                    className="gss-layerDel"
                    type="button"
                    aria-label={`Supprimer la couche ${layer.name || i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteLayer(layer.id);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div
                  className={`gss-layerBody ${isOpen ? "gss-layerBodyOpen" : ""}`}
                >
                  <div style={{ marginBottom: 6 }}>
                    <label className="gss-label" htmlFor={`layer-name-${layer.id}`}>
                      Nom de la couche
                    </label>
                    <input
                      id={`layer-name-${layer.id}`}
                      className="gss-input"
                      type="text"
                      value={layer.name}
                      onChange={(e) => updateLayer(layer.id, { name: e.target.value })}
                      placeholder="Description du sol"
                    />
                  </div>
                  <div className="gss-fieldRow" style={{ marginBottom: 6 }}>
                    <div>
                      <label
                        className="gss-label"
                        htmlFor={`layer-depth-${layer.id}`}
                      >
                        Profondeur de base (m/TN)
                      </label>
                      <input
                        id={`layer-depth-${layer.id}`}
                        className="gss-input"
                        type="number"
                        value={layer.depth}
                        step={0.05}
                        min={minDepth}
                        max={20}
                        onChange={(e) =>
                          updateLayer(layer.id, {
                            depth: clampNumber(Number(e.target.value), minDepth, 20),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label
                        className="gss-label"
                        htmlFor={`layer-texture-${layer.id}`}
                      >
                        Texture
                      </label>
                      <select
                        id={`layer-texture-${layer.id}`}
                        className="gss-select"
                        value={layer.hatch}
                        onChange={(e) =>
                          updateLayer(layer.id, {
                            hatch: e.target.value as SoilPattern,
                          })
                        }
                      >
                        {SOIL_PATTERNS.map((p) => (
                          <option key={p} value={p}>
                            {PATTERN_LABELS[p]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div style={{ marginBottom: 6 }}>
                    <label
                      className="gss-label"
                      htmlFor={`layer-notes-${layer.id}`}
                    >
                      Notes / Description
                    </label>
                    <input
                      id={`layer-notes-${layer.id}`}
                      className="gss-input"
                      type="text"
                      value={layer.description}
                      onChange={(e) =>
                        updateLayer(layer.id, { description: e.target.value })
                      }
                      placeholder="Notes supplémentaires"
                    />
                  </div>
                  <div>
                    <label className="gss-label">Couleur</label>
                    <div className="gss-colorDotRow">
                      {SOIL_COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          className={`gss-colorDot ${
                            layer.color === col ? "gss-colorDotSelected" : ""
                          }`}
                          style={{ background: col }}
                          aria-label={`Définir la couleur de la couche sur ${col}`}
                          onClick={() => updateLayer(layer.id, { color: col })}
                        />
                      ))}
                      <input
                        className="gss-colorPicker"
                        type="color"
                        value={layer.color}
                        onChange={(e) =>
                          updateLayer(layer.id, { color: e.target.value })
                        }
                        aria-label="Choisir une couleur personnalisée"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button className="gss-addBtn" type="button" onClick={addLayer}>
          ＋ Ajouter une couche
        </button>

        <div className="gss-actionRow">
          <button className="gss-btn gss-btnSecondary" type="button" onClick={resetAll}>
            Réinitialiser
          </button>
          <button
            className="gss-btn gss-btnPrimary"
            type="button"
            onClick={() => {
              // Preview is derived from state; this is a no-op button kept for parity.
              setLayers((prev) => [...prev]);
            }}
          >
            Générer ↻
          </button>
          <button className="gss-btn gss-btnExport" type="button" onClick={exportSVG}>
            SVG ↓
          </button>
        </div>
      </div>

      <div className="gss-previewPane">
        <div className="gss-previewToolbar">
          <span>Aperçu de la coupe</span>
          <div className="gss-toolbarBtns">
            <button className="gss-toolbarBtn" type="button" onClick={exportPDF}>
              Imprimer / PDF
            </button>
            <button className="gss-toolbarBtn" type="button" onClick={exportSVG}>
              Exporter SVG
            </button>
            <button className="gss-toolbarBtn" type="button" onClick={exportPNG}>
              Exporter PNG
            </button>
          </div>
        </div>

        <div className="gss-svgContainer" ref={svgContainerRef}>
          {svgMarkup ? (
            <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
          ) : (
            <div className="gss-emptyState">
              <p>
                Ajoutez des couches de sol dans le panneau
                <br />
                puis cliquez sur <strong>Générer</strong> pour afficher l’aperçu.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
