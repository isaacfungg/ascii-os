import { useLayoutEffect, useRef } from "react";

const width = 600;
const height = 380;
const cx = width / 2;
const cy = height / 2;
const horizon = 60;
const tilt = -0.16;
const tau = 2 * Math.PI;
const palette = ".:+*#%@";
const noise = (seed: number) => {
  const value = Math.sin(seed * 73.38 + 5.72) * 43758.5453;
  return value - Math.floor(value);
};
const seeds = (length: number, salt: number) =>
  Array.from({ length }, (_, i) => ({
    azimuth: noise(i + salt) * tau,
    radius: noise(i + salt + 401),
    heat: noise(i + salt + 863),
    phase: noise(i + salt + 1218)
  }));

const disk = seeds(1080, 0);
const lensed = seeds(520, 1990);
const stars = seeds(120, 2710);
const streams = seeds(180, 3790);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

function ink(ctx: CanvasRenderingContext2D, x: number, y: number, light: number) {
  if (light < 0.1) return;
  ctx.globalAlpha = clamp(light);
  ctx.fillText(
    palette[Math.min(palette.length - 1, Math.floor(light * palette.length))],
    x,
    y
  );
}

function draw(ctx: CanvasRenderingContext2D, seconds: number, font: string) {
  const progress = clamp(seconds / 5.3);
  const spin = seconds * (0.23 + 0.123 * seconds);
  const gain = 0.62 + 0.54 * progress;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `8px ${font}`;

  // The nearer the horizon, the more the surrounding stars arc and bunch up.
  for (const star of stars) {
    const radius = 79 + star.radius * 210 - progress * 23;
    const bend = (3900 / (radius * radius)) * (0.4 + progress);
    const phase = star.azimuth + bend + spin * bend * 0.23;
    const x = Math.cos(phase) * radius;
    const y = Math.sin(phase) * radius * 0.64;
    if (Math.hypot(x, y) > horizon + 5) {
      ink(ctx, x, y, (0.18 + star.heat * 0.37) * (1 - 0.25 * progress));
    }
  }

  ctx.rotate(tilt);
  const drawDisk = (front: boolean) => {
    ctx.font = `9px ${font}`;
    for (const cell of disk) {
      const radius = 73 + cell.radius ** 1.65 * 211;
      const angle = cell.azimuth + spin * (1.55 - cell.radius * 0.9);
      const depth = Math.sin(angle);
      if (depth >= 0 !== front) continue;
      const x = radius * Math.cos(angle);
      const y = radius * 0.205 * depth + (cell.phase - 0.5) * (5 + cell.radius * 19);
      const rim = 0.54 + 0.46 * Math.cos(angle + 0.38);
      const brightness =
        gain *
        (0.24 + cell.heat * 0.62) *
        (1 - 0.58 * cell.radius) *
        (0.51 + 0.49 * rim) *
        (front ? 1.12 : 0.65);
      ink(ctx, x, y, brightness);
    }
  };

  drawDisk(false);

  // Higher-order images of the far side bend around the horizon. The lower
  // image is compressed and dimmer, while the upper arch has a deep bright rim.
  ctx.font = `8px ${font}`;
  for (const cell of lensed) {
    const lower = cell.phase > 0.72;
    const angle = ((cell.azimuth / tau + spin * (lower ? 0.12 : 0.19)) % 1) * Math.PI;
    const arc = Math.sin(angle);
    const x = Math.cos(angle) * (70 + cell.radius * (lower ? 61 : 89));
    const y = (lower ? 1 : -1) * arc * (62 + cell.radius * (lower ? 18 : 54));
    const light =
      (0.27 + cell.heat * 0.62) *
      (1 - 0.48 * cell.radius) *
      (0.54 + 0.46 * arc) *
      gain *
      (lower ? 0.62 : 1.3);
    ink(ctx, x, y, light);
  }

  // The shadow itself stays fixed while the orbiting material moves around it.
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(0, 0, horizon, 0, tau);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  for (let band = 0; band < 3; band++) {
    ctx.globalAlpha = (0.13 - band * 0.037) * gain;
    ctx.lineWidth = 1 + band * 2;
    ctx.beginPath();
    ctx.arc(0, 0, horizon + band * 1.4, 0, tau);
    ctx.stroke();
  }

  ctx.fillStyle = "#fff";
  drawDisk(true);

  // Thin, coherent bands make the front disk and the bent image legible
  // through the surrounding gas. Their luminous sections flow along each arc.
  ctx.font = `8px ${font}`;
  for (let band = 0; band < 4; band++) {
    const radius = 76 + band * 13;
    for (let index = 0; index <= 48; index++) {
      const angle = (index / 48) * Math.PI;
      const current = 0.66 + 0.34 * Math.sin(10 * angle - spin * 2 + band);
      const light = gain * current * (1 - band * 0.13);
      const x = Math.cos(angle) * (radius + 51);
      ink(ctx, x, Math.sin(angle) * radius * 0.215, light);
      const archX = Math.cos(angle) * (radius + 8);
      const archY = Math.sin(angle) * (radius - 10);
      if (Math.hypot(archX, archY) > horizon + 1) {
        ink(ctx, archX, -archY, light * 0.9);
        ink(ctx, archX, archY * 0.91, light * 0.48);
      }
    }
  }

  ctx.font = `7px ${font}`;
  for (const cell of streams) {
    const travel = (cell.radius + seconds * (0.115 + progress * 0.095)) % 1;
    const radius = 66 + (1 - travel) ** 1.65 * (132 + cell.heat * 115);
    const angle = cell.azimuth + travel ** 2 * 3.4 + spin * 0.18;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * (0.24 + cell.phase * 0.44);
    if (Math.hypot(x, y) > horizon + 3) {
      ink(ctx, x, y, (0.2 + cell.heat * 0.48) * Math.sin(travel * Math.PI) * gain);
    }
  }
  ctx.restore();
}

export default function BlackHoleArtwork() {
  const surface = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d");
    const desktop = canvas?.closest<HTMLElement>(".os-desktop");
    if (!canvas || !ctx || !desktop) return;

    const resolution = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * resolution;
    canvas.height = height * resolution;
    ctx.scale(resolution, resolution);
    const font =
      getComputedStyle(canvas).getPropertyValue("--os-art-font").trim() || "monospace";
    let request = 0;
    let previous = -Infinity;
    const started = performance.now();
    const frame = (now: number) => {
      if (document.hidden) return;
      if (desktop.dataset.blackHole === "quiet") {
        draw(ctx, 2, font);
        return;
      }
      const elapsed = (now - started) / 1000;
      if (elapsed > 6) return;
      if (now - previous >= 1000 / 32) {
        draw(ctx, elapsed, font);
        previous = now;
      }
      request = requestAnimationFrame(frame);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(request);
      if (!document.hidden) request = requestAnimationFrame(frame);
    };

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      cancelAnimationFrame(request);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  return <canvas ref={surface} className="black-hole-vortex" aria-hidden="true" />;
}
