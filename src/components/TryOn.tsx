"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { useT } from "@/components/LocaleProvider";
import { formatPrice } from "@/lib/site";
import { CHEEK_CENTRES, LIDS, LIPS_INNER, LIPS_OUTER, eyeshadowPolygon, faceWidth, hexToRgb, toPixels, upVector, type Pt, type Region } from "@/lib/tryon/geometry";

export type TryOnProduct = { slug: string; name: string; region: Region; image: string; pricePence: number; shades: { name: string; hex: string; pricePence: number }[] };
type Landmarks = Pt[];
type Finish = "matte" | "satin" | "gloss";
type FaceMeshCtor = new (o: { locateFile: (f: string) => string }) => { setOptions(o: object): void; onResults(cb: (r: { multiFaceLandmarks?: Landmarks[] }) => void): void; send(i: { image: CanvasImageSource }): Promise<void>; close(): void };

const BASE = "/try-on/mediapipe/";
const loadScript = () => new Promise<void>((ok, bad) => {
  if ((window as unknown as { FaceMesh?: unknown }).FaceMesh) return ok();
  const s = document.createElement("script"); s.src = `${BASE}face_mesh.js`; s.onload = () => ok(); s.onerror = () => bad(new Error("script")); document.head.appendChild(s);
});

/** Paints one product's shade onto the face. Each layer is drawn on its own canvas, softened, then blended over the picture. */
function paint(ctx: CanvasRenderingContext2D, lm: Landmarks, region: Region, rgb: [number, number, number], strength: number, w: number, h: number, finish: Finish = "satin") {
  const layer = document.createElement("canvas"); layer.width = w; layer.height = h;
  const l = layer.getContext("2d")!; const color = (a: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const fw = faceWidth(lm, w, h);
  if (region === "lips") {
    const poly = (pts: Pt[]) => { l.beginPath(); pts.forEach((p, i) => (i ? l.lineTo(p.x, p.y) : l.moveTo(p.x, p.y))); l.closePath(); };
    l.fillStyle = color(1); poly(toPixels(lm, LIPS_OUTER, w, h)); l.fill();
    l.globalCompositeOperation = "destination-out"; poly(toPixels(lm, LIPS_INNER, w, h)); l.fill(); l.globalCompositeOperation = "source-over";
  } else if (region === "cheeks") {
    const up = upVector(lm, w, h);
    for (const i of CHEEK_CENTRES) {
      const c = { x: lm[i].x * w + up.x * fw * 0.02, y: lm[i].y * h + up.y * fw * 0.02 }, r = fw * 0.2;
      const g = l.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); g.addColorStop(0, color(0.9)); g.addColorStop(1, color(0));
      l.fillStyle = g; l.beginPath(); l.arc(c.x, c.y, r, 0, Math.PI * 2); l.fill();
    }
  } else {
    const up = upVector(lm, w, h);
    for (const lid of LIDS) { const pts = eyeshadowPolygon(toPixels(lm, lid, w, h), up, fw * 0.07); l.fillStyle = color(1); l.beginPath(); pts.forEach((p, i) => (i ? l.lineTo(p.x, p.y) : l.moveTo(p.x, p.y))); l.closePath(); l.fill(); }
  }
  const blur = region === "cheeks" ? 0 : Math.max(1, fw * (region === "lips" ? 0.008 : 0.02));
  ctx.save(); ctx.filter = blur ? `blur(${blur}px)` : "none";
  // A solid layer for colour and a multiplied one so the lip lines and skin texture still show through.
  const solid = region === "lips" ? { matte: 0.72, satin: 0.55, gloss: 0.48 }[finish] : region === "cheeks" ? 0.5 : 0.55;
  ctx.globalAlpha = solid * strength; ctx.drawImage(layer, 0, 0);
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.35 * strength; ctx.drawImage(layer, 0, 0);
  ctx.restore();
  if (region === "lips" && finish !== "matte") {
    // A soft highlight on the lower lip and a thin one on the upper lip, clipped to the lips, so the colour reads as wet.
    const pt = (i: number) => ({ x: lm[i].x * w, y: lm[i].y * h });
    const clip = new Path2D();
    for (const ring of [LIPS_OUTER, LIPS_INNER]) toPixels(lm, ring, w, h).forEach((p, i, a) => { if (!i) clip.moveTo(p.x, p.y); else clip.lineTo(p.x, p.y); if (i === a.length - 1) clip.closePath(); });
    ctx.save(); ctx.clip(clip, "evenodd");
    const lower = { x: (pt(14).x + pt(17).x) / 2, y: (pt(14).y + pt(17).y) / 2 }, up = upVector(lm, w, h);
    const power = (finish === "gloss" ? 0.55 : 0.2) * strength;
    const spot = (c: { x: number; y: number }, rx: number, ry: number, a: number) => {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(up.x, -up.y)); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    spot(lower, fw * 0.1, fw * 0.025, power);
    spot({ x: (pt(0).x + pt(13).x) / 2, y: (pt(0).y + pt(13).y) / 2 }, fw * 0.07, fw * 0.012, power * 0.6);
    ctx.restore();
  }
}

export function TryOn({ products, initialProduct, initialShade }: { products: TryOnProduct[]; initialProduct: string; initialShade: string }) {
  const { t } = useT();
  const cart = useCart();
  const [region, setRegion] = useState<Region>(products.find((p) => p.slug === initialProduct)?.region ?? "lips");
  const [slug, setSlug] = useState(products.find((p) => p.slug === initialProduct)?.slug ?? products.find((p) => p.region === "lips")?.slug ?? products[0]?.slug ?? "");
  const product = products.find((p) => p.slug === slug);
  const [shade, setShade] = useState(product?.shades.find((s) => s.name === initialShade)?.name ?? product?.shades[0]?.name ?? "");
  const [strength, setStrength] = useState(0.8);
  const [finish, setFinish] = useState<Finish>("satin");
  const [mode, setMode] = useState<"idle" | "loading" | "live" | "photo" | "denied" | "error">("idle");
  const [noFace, setNoFace] = useState(false);
  const [added, setAdded] = useState(false);
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const mesh = useRef<InstanceType<FaceMeshCtor> | null>(null), stream = useRef<MediaStream | null>(null), raf = useRef(0), photo = useRef<HTMLImageElement | null>(null), last = useRef<Landmarks | null>(null);
  const look = useRef({ region, product, shade, strength, finish }); look.current = { region, product, shade, strength, finish };

  const draw = useCallback((src: CanvasImageSource, w: number, h: number, lm: Landmarks | null) => {
    const c = canvas.current; if (!c) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext("2d")!; ctx.clearRect(0, 0, w, h); ctx.drawImage(src, 0, 0, w, h);
    const { product: p, shade: sh, strength: st, region: rg, finish: fi } = look.current;
    const rgb = hexToRgb(p?.shades.find((s) => s.name === sh)?.hex ?? "");
    if (lm && rgb && p && p.region === rg) paint(ctx, lm, rg, rgb, st, w, h, fi);
  }, []);

  const ensureMesh = useCallback(async () => {
    if (mesh.current) return mesh.current;
    await loadScript();
    const FM = (window as unknown as { FaceMesh: FaceMeshCtor }).FaceMesh;
    const m = new FM({ locateFile: (f) => `${BASE}${f}` });
    m.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    m.onResults((r) => {
      const raw = r.multiFaceLandmarks?.[0] ?? null;
      // Live video: blend each point with where it was a moment ago so the colour does not shake. A still photo is used as it is.
      const prev = last.current;
      const lm = raw && prev && !photo.current && prev.length === raw.length ? raw.map((p, i) => ({ x: prev[i].x + (p.x - prev[i].x) * 0.55, y: prev[i].y + (p.y - prev[i].y) * 0.55 })) : raw;
      last.current = lm; setNoFace(!lm);
      const src = look.current && (photo.current ?? video.current); const el = src as HTMLVideoElement | HTMLImageElement | null; if (!el) return;
      const w = (el as HTMLVideoElement).videoWidth || (el as HTMLImageElement).naturalWidth, h = (el as HTMLVideoElement).videoHeight || (el as HTMLImageElement).naturalHeight;
      if (w && h) draw(el, w, h, lm);
    });
    mesh.current = m; return m;
  }, [draw]);

  const stop = useCallback(() => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((tr) => tr.stop()); stream.current = null; }, []);
  useEffect(() => () => { stop(); mesh.current?.close(); }, [stop]);
  // Colour or strength changed on a still photo: repaint it.
  useEffect(() => { const img = photo.current; if (mode === "photo" && img) draw(img, img.naturalWidth, img.naturalHeight, last.current); }, [mode, shade, slug, strength, region, finish, draw]);

  async function startCamera() {
    setMode("loading"); setNoFace(false); photo.current = null;
    try {
      const m = await ensureMesh();
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      stream.current = s; const v = video.current!; v.srcObject = s; v.playsInline = true; v.muted = true; await v.play();
      setMode("live");
      let busy = false;
      const tick = async () => { if (!stream.current) return; if (!busy && v.readyState >= 2) { busy = true; try { await m.send({ image: v }); } catch { /* skip a frame */ } busy = false; } raf.current = requestAnimationFrame(tick); };
      tick();
    } catch (e) { stop(); setMode(e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError") ? "denied" : "error"); }
  }
  async function usePhoto(file: File | undefined) {
    if (!file) return; stop(); setMode("loading"); setNoFace(false);
    try {
      const m = await ensureMesh();
      const img = new Image(); img.src = URL.createObjectURL(file); await img.decode();
      photo.current = img; setMode("photo"); await m.send({ image: img });
    } catch { setMode("error"); }
  }
  const pick = (r: Region) => { setRegion(r); const p = products.find((x) => x.region === r); if (p) { setSlug(p.slug); setShade(p.shades[0].name); } setAdded(false); };
  const chosen = product?.shades.find((s) => s.name === shade);
  const add = () => {
    if (!product || !chosen) return;
    // Inside the Miss Petty app the page hands the shade to the app's own basket instead of the website's.
    const bridge = (window as unknown as { ReactNativeWebView?: { postMessage(m: string): void } }).ReactNativeWebView;
    if (bridge) { bridge.postMessage(JSON.stringify({ type: "add", slug: product.slug, name: product.name, variant: chosen.name, pricePence: chosen.pricePence, image: product.image })); setAdded(true); return; }
    cart.add({ slug: `${product.slug}::${chosen.name}`, name: `${product.name} - ${chosen.name}`, pricePence: chosen.pricePence, image: product.image, variant: chosen.name }, 1); setAdded(true);
  };
  const labels: Record<Region, string> = { lips: t("Lips"), cheeks: t("Cheeks"), eyes: t("Eyes") };
  const regions = (["lips", "cheeks", "eyes"] as Region[]).filter((r) => products.some((p) => p.region === r));

  if (!products.length) return <main className="mx-auto max-w-xl px-5 py-16 text-center"><h1 className="serif text-3xl">{t("Virtual try-on")}</h1><p className="mt-4">{t("There are no shades to try on just now. Please check back soon.")}</p></main>;
  const active = mode === "live" || mode === "photo";
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <h1 className="serif text-3xl md:text-4xl">{t("Virtual try-on")}</h1>
      <p className="mt-2 max-w-2xl text-ink/70">{t("See a shade on your own face before you buy. Everything happens on your device: your camera picture is never sent or saved.")}</p>
      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden bg-ink/5" style={{ transform: "translateZ(0)" }}>
            <video ref={video} className="hidden" playsInline muted />
            <canvas ref={canvas} aria-label={t("Your face with the chosen shade")} className="absolute inset-0 h-full w-full object-cover" style={{ transform: mode === "live" ? "scaleX(-1)" : undefined, display: active ? "block" : "none" }} />
            {!active ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                {mode === "loading" ? <p role="status">{t("Getting ready…")}</p> : (
                  <>
                    <p>{mode === "denied" ? t("Camera access was blocked. Allow the camera for this site in your browser settings, or upload a photo instead.") : mode === "error" ? t("We could not start the try-on on this device. You can upload a photo instead.") : t("Allow your camera when asked, and keep your face in the frame in good light.")}</p>
                    <button type="button" onClick={startCamera} className="btn">{t("Start camera")}</button>
                  </>
                )}
              </div>
            ) : null}
            {active && noFace ? <p role="status" className="absolute inset-x-4 bottom-4 bg-paper/90 p-2 text-center text-sm">{t("We cannot see a face yet. Look at the camera in good light.")}</p> : null}
          </div>
          <div className="mx-auto mt-3 flex max-w-md flex-wrap items-center justify-between gap-3 text-sm">
            {mode === "live" ? <button type="button" onClick={() => { stop(); setMode("idle"); }} className="underline">{t("Stop camera")}</button> : <span />}
            <label className="cursor-pointer underline">{t("Use a photo instead")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => usePhoto(e.target.files?.[0])} /></label>
          </div>
        </div>

        <div className="space-y-6">
          <div role="tablist" aria-label={t("Where to try it")} className="flex gap-2">
            {regions.map((r) => <button key={r} role="tab" aria-selected={region === r} onClick={() => pick(r)} className={`flex-1 border px-3 py-2 text-sm ${region === r ? "border-ink bg-ink text-paper" : "border-ink/20"}`}>{labels[r]}</button>)}
          </div>
          <div>
            <label htmlFor="tryon-product" className="text-xs uppercase tracking-widest text-ink/60">{t("Product")}</label>
            <select id="tryon-product" value={slug} onChange={(e) => { const p = products.find((x) => x.slug === e.target.value)!; setSlug(p.slug); setShade(p.shades[0].name); setAdded(false); }} className="mt-1 w-full border border-ink/20 bg-paper px-3 py-2">
              {products.filter((p) => p.region === region).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-ink/60">{t("Shade")}: <span className="text-ink">{shade}</span></p>
            <div role="radiogroup" aria-label={t("Shade")} className="mt-2 flex flex-wrap gap-3">
              {product?.shades.map((s) => <button key={s.name} role="radio" aria-checked={shade === s.name} aria-label={s.name} title={s.name} onClick={() => { setShade(s.name); setAdded(false); }} className={`h-10 w-10 rounded-full border-2 ${shade === s.name ? "border-ink ring-2 ring-ink/30 ring-offset-2" : "border-white shadow"}`} style={{ background: s.hex }} />)}
            </div>
          </div>
          {region === "lips" ? (
            <div role="radiogroup" aria-label={t("Finish")} className="flex gap-2">
              {(["matte", "satin", "gloss"] as Finish[]).map((f) => <button key={f} role="radio" aria-checked={finish === f} onClick={() => setFinish(f)} className={`flex-1 border px-3 py-2 text-sm ${finish === f ? "border-ink bg-ink text-paper" : "border-ink/20"}`}>{{ matte: t("Matte"), satin: t("Satin"), gloss: t("Gloss") }[f]}</button>)}
            </div>
          ) : null}
          <div>
            <label htmlFor="tryon-strength" className="text-xs uppercase tracking-widest text-ink/60">{t("Intensity")}</label>
            <input id="tryon-strength" type="range" min={0.2} max={1} step={0.05} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="mt-2 w-full" />
          </div>
          {product && chosen ? (
            <div className="space-y-3 border-t border-ink/10 pt-5">
              <p>{product.name} - {chosen.name}: <strong>{formatPrice(chosen.pricePence)}</strong></p>
              <button type="button" onClick={add} className="btn w-full">{added ? t("Added to your basket") : t("Add to basket")}</button>
              <a href={`/products/${product.slug}`} className="block text-center text-sm underline">{t("View product")}</a>
            </div>
          ) : null}
          <p className="text-xs text-ink/50">{t("Colours on screen are a guide and can look different in real life.")}</p>
        </div>
      </div>
    </main>
  );
}
