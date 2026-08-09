import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  animate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";

import {
  Smartphone,
  Wallet,
  KeyRound,
  Headphones,
  IdCard,
  Backpack,
  Watch,
  Glasses,
} from "lucide-react";

/* =========================================================
   CONFIG
========================================================= */

const ITEMS_POOL = [
  { name: "Gadget", icon: Smartphone },
  { name: "Wallet", icon: Wallet },
  { name: "Keys", icon: KeyRound },
  { name: "Earbuds", icon: Headphones },
  { name: "ID Card", icon: IdCard },
  { name: "Backpack", icon: Backpack },
  { name: "Watch", icon: Watch },
  { name: "Glasses", icon: Glasses },
];

const CITY_POOL = [
  "Hyderabad",
  "Bengaluru",
  "Chennai",
  "Mumbai",
  "Delhi",
  "Pune",
  "Kochi",
  "Kolkata",
  "Jaipur",
  "Ahmedabad",
];

const HEADING_BOX = { x0: 2, x1: 46, y0: 18, y1: 84 };

/* =========================================================
   HELPERS
========================================================= */

const random = (min, max) => min + Math.random() * (max - min);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function orbitPoint(orbital, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  const rot = (orbital.rotate * Math.PI) / 180;
  const dx = orbital.rx * Math.cos(rad);
  const dy = orbital.ry * Math.sin(rad);
  return {
    x: orbital.cx + dx * Math.cos(rot) - dy * Math.sin(rot),
    y: orbital.cy + dx * Math.sin(rot) + dy * Math.cos(rot),
  };
}

function pointInBox(x, y, box) {
  return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
}

function ccw(ax, ay, bx, by, cx, cy) {
  return (cy - ay) * (bx - ax) - (by - ay) * (cx - ax);
}

function segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  const d1 = ccw(x3, y3, x4, y4, x1, y1);
  const d2 = ccw(x3, y3, x4, y4, x2, y2);
  const d3 = ccw(x1, y1, x2, y2, x3, y3);
  const d4 = ccw(x1, y1, x2, y2, x4, y4);
  return (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  );
}

function segmentIntersectsBox(x1, y1, x2, y2, box) {
  if (pointInBox(x1, y1, box) || pointInBox(x2, y2, box)) return true;
  const { x0, x1: bx1, y0, y1: by1 } = box;
  const edges = [
    [x0, y0, bx1, y0],
    [bx1, y0, bx1, by1],
    [bx1, by1, x0, by1],
    [x0, by1, x0, y0],
  ];
  return edges.some(([ex1, ey1, ex2, ey2]) =>
    segmentsIntersect(x1, y1, x2, y2, ex1, ey1, ex2, ey2),
  );
}

function randomOutsideHeading(tries = 20) {
  for (let i = 0; i < tries; i++) {
    const x = random(4, 96);
    const y = random(6, 94);
    if (!pointInBox(x, y, HEADING_BOX)) return { x, y };
  }
  return { x: random(58, 94), y: random(10, 90) };
}

function nearestItemKey(point, items, orbitalById, avoidBox) {
  const ranked = items
    .map((it) => {
      const p = orbitPoint(orbitalById[it.orbital], it.phase);
      return { key: it.key, d: Math.hypot(p.x - point.x, p.y - point.y), p };
    })
    .sort((a, b) => a.d - b.d);
  if (avoidBox) {
    const safe = ranked.find(
      (r) => !segmentIntersectsBox(r.p.x, r.p.y, point.x, point.y, avoidBox),
    );
    if (safe) return safe.key;
  }
  return ranked[0].key;
}

/* =========================================================
   SCENE GENERATION
========================================================= */

function buildDesktopScene() {
  const orbitalCount = 6;
  const orbitals = Array.from({ length: orbitalCount }, (_, i) => {
    const { x, y } = randomOutsideHeading();
    return {
      id: `o${i}`,
      cx: x,
      cy: y,
      rx: 7 + Math.random() * 12,
      ry: 3.5 + Math.random() * 5.5,
      rotate: -30 + Math.random() * 60,
      depth: 0.3 + Math.random() * 0.7,
      duration: 95 + Math.random() * 95,
    };
  });
  const orbitalById = Object.fromEntries(orbitals.map((o) => [o.id, o]));

  const icons = shuffle(ITEMS_POOL);
  const itemCount = 7;
  const items = Array.from({ length: itemCount }, (_, i) => ({
    key: `item-${i}`,
    ...icons[i % icons.length],
    orbital: orbitals[i % orbitals.length].id,
    phase: Math.random() * 360,
    depth: 0.25 + Math.random() * 0.75,
  }));

  const cityNames = shuffle(CITY_POOL).slice(0, 7);
  const locations = cityNames.map((label, i) => {
    const { x, y } = randomOutsideHeading();
    return {
      key: `city-${i}`,
      label,
      x,
      y,
      depth: 0.25 + Math.random() * 0.5,
      baseline: Math.random() < 0.4 ? 0.06 + Math.random() * 0.08 : 0,
    };
  });

  const connections = locations.map((loc) => ({
    from: nearestItemKey(loc, items, orbitalById, HEADING_BOX),
    to: loc.key,
  }));

  for (let i = 0; i < 2; i++) {
    const a = items[Math.floor(Math.random() * items.length)];
    const b = items[Math.floor(Math.random() * items.length)];
    if (a.key === b.key) continue;
    const pa = orbitPoint(orbitalById[a.orbital], a.phase);
    const pb = orbitPoint(orbitalById[b.orbital], b.phase);
    if (segmentIntersectsBox(pa.x, pa.y, pb.x, pb.y, HEADING_BOX)) continue;
    connections.push({ from: a.key, to: b.key, kind: "item-item" });
  }

  return { orbitals, items, locations, connections };
}

function buildCompactScene() {
  const orbitals = [
    {
      id: "c0",
      cx: 97,
      cy: 50,
      rx: 2.2,
      ry: 34 + Math.random() * 10,
      rotate: 0,
      depth: 0.6,
      duration: 130,
    },
    {
      id: "c1",
      cx: 3,
      cy: 50,
      rx: 2.2,
      ry: 30 + Math.random() * 10,
      rotate: 0,
      depth: 0.5,
      duration: 150,
    },
  ];

  const icons = shuffle(ITEMS_POOL);
  const items = Array.from({ length: 4 }, (_, i) => ({
    key: `item-${i}`,
    ...icons[i % icons.length],
    orbital: orbitals[i % 2].id,
    phase: Math.random() * 360,
    depth: 0.4 + Math.random() * 0.6,
  }));

  const cityNames = shuffle(CITY_POOL).slice(0, 3);
  const locations = cityNames.map((label, i) => {
    const orbital = orbitals[i % 2];
    return {
      key: `city-${i}`,
      label,
      x: orbital.cx,
      y: 12 + Math.random() * 76,
      depth: 0.3 + Math.random() * 0.4,
      baseline: Math.random() < 0.3 ? 0.08 : 0,
      orbital: orbital.id,
    };
  });

  const connections = locations.map((loc) => {
    const sameColumn = items.filter((it) => it.orbital === loc.orbital);
    const pool = sameColumn.length ? sameColumn : items;
    return { from: pool[Math.floor(Math.random() * pool.length)].key, to: loc.key };
  });

  return { orbitals, items, locations, connections };
}

function buildScene(compact) {
  return compact ? buildCompactScene() : buildDesktopScene();
}

/* =========================================================
   METEORS
========================================================= */

const METEOR_TINTS = {
  white:
    "linear-gradient(90deg, transparent, rgba(255,255,255,0.3) 45%, rgba(255,255,255,0.95))",
  blue: "linear-gradient(90deg, transparent, rgba(147,197,253,0.3) 45%, rgba(191,219,254,0.9))",
  violet:
    "linear-gradient(90deg, transparent, rgba(196,181,253,0.3) 45%, rgba(221,214,254,0.9))",
};
const METEOR_TINT_NAMES = Object.keys(METEOR_TINTS);

function buildMeteors(count) {
  return Array.from({ length: count }, (_, i) => {
    const trBl = i % 2 === 0;
    const x1 = trBl ? 60 + Math.random() * 36 : Math.random() * 32;
    const y1 = Math.random() * 16;
    const x2 = trBl ? Math.random() * 32 : 60 + Math.random() * 36;
    const y2 = 80 + Math.random() * 20;
    const subtle = Math.random() < 0.5;
    return {
      id: i,
      x1,
      y1,
      x2,
      y2,
      length: 20 + Math.random() * 24,
      duration: 3 + Math.random() * 2.6,
      delay: 1 + i * 1.6 + Math.random() * 2.2,
      gap: 6 + Math.random() * 9,
      peak: subtle ? 0.3 + Math.random() * 0.15 : 0.68 + Math.random() * 0.2,
      tint: METEOR_TINT_NAMES[i % METEOR_TINT_NAMES.length],
    };
  });
}

function Meteor({ meteor }) {
  const angle =
    (Math.atan2(meteor.y2 - meteor.y1, meteor.x2 - meteor.x1) * 180) / Math.PI;
  return (
    <motion.div
      className="pointer-events-none absolute h-px -translate-x-1/2 -translate-y-1/2"
      style={{
        width: meteor.length,
        rotate: angle,
        zIndex: 12,
        background: METEOR_TINTS[meteor.tint],
      }}
      initial={{ left: `${meteor.x1}%`, top: `${meteor.y1}%`, opacity: 0 }}
      animate={{
        left: [`${meteor.x1}%`, `${meteor.x2}%`],
        top: [`${meteor.y1}%`, `${meteor.y2}%`],
        opacity: [0, meteor.peak, meteor.peak, 0],
      }}
      transition={{
        duration: meteor.duration,
        repeat: Infinity,
        repeatDelay: meteor.gap,
        delay: meteor.delay,
        ease: "linear",
        opacity: { duration: meteor.duration, times: [0, 0.18, 0.75, 1], ease: "linear" },
      }}
    />
  );
}

/* =========================================================
   ORBIT ANGLES
========================================================= */

function useOrbitalAngles(orbitals, reduced) {
  const values = orbitals.map(() => useMotionValue(random(0, 360)));

  useEffect(() => {
    if (reduced) return undefined;
    const controls = orbitals.map((orbital, i) => {
      const start = values[i].get();
      return animate(values[i], [start, start + 360], {
        duration: orbital.duration,
        repeat: Infinity,
        ease: "linear",
      });
    });
    return () => controls.forEach((c) => c.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, orbitals]);

  return useMemo(
    () => Object.fromEntries(orbitals.map((o, i) => [o.id, values[i]])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orbitals],
  );
}

/* =========================================================
   NETWORK STORY ENGINE
   quiet -> detect -> search -> connect -> spark -> match -> settle
========================================================= */

function useNetworkStory({
  connections,
  itemById,
  orbitalById,
  locationById,
  angleMVs,
  reduced,
  success,
}) {
  const [story, setStory] = useState(null);
  const prevRef = useRef(null);

  useEffect(() => {
    if (reduced || success || connections.length === 0) return undefined;
    const timers = [];
    const schedule = (fn, ms) => timers.push(setTimeout(fn, ms));

    const scheduleNext = () => schedule(playStory, random(5000, 9000));

    function playStory() {
      let conn = connections[Math.floor(Math.random() * connections.length)];
      if (connections.length > 1) {
        let tries = 0;
        while (conn === prevRef.current && tries < 6) {
          conn = connections[Math.floor(Math.random() * connections.length)];
          tries++;
        }
      }
      prevRef.current = conn;

      const item = itemById[conn.from];
      if (!item) {
        scheduleNext();
        return;
      }
      const orbital = orbitalById[item.orbital];
      const angleNow = angleMVs[item.orbital]?.get() ?? 0;
      const startPoint = orbitPoint(orbital, angleNow + item.phase);

      const kind = conn.kind === "item-item" ? "item-item" : "item-location";
      let endPoint;
      if (kind === "item-item") {
        const other = itemById[conn.to];
        if (!other) {
          scheduleNext();
          return;
        }
        const otherOrbital = orbitalById[other.orbital];
        const otherAngle = angleMVs[other.orbital]?.get() ?? 0;
        endPoint = orbitPoint(otherOrbital, otherAngle + other.phase);
      } else {
        const loc = locationById[conn.to];
        if (!loc) {
          scheduleNext();
          return;
        }
        endPoint = { x: loc.x, y: loc.y };
      }

      const id = `${Date.now()}-${Math.random()}`;
      const base = { id, kind, fromKey: conn.from, toKey: conn.to, startPoint, endPoint };

      setStory({ ...base, phase: "detect" });
      schedule(() => setStory((s) => (s?.id === id ? { ...s, phase: "search" } : s)), 600);
      schedule(
        () => setStory((s) => (s?.id === id ? { ...s, phase: "connect" } : s)),
        600 + 1150,
      );
      schedule(
        () => setStory((s) => (s?.id === id ? { ...s, phase: "spark" } : s)),
        600 + 1150 + 150,
      );
      schedule(
        () => setStory((s) => (s?.id === id ? { ...s, phase: "match" } : s)),
        600 + 1150 + 150 + 750,
      );
      schedule(
        () => setStory((s) => (s?.id === id ? { ...s, phase: "settle" } : s)),
        600 + 1150 + 150 + 750 + 1500,
      );
      schedule(() => {
        setStory((s) => (s?.id === id ? null : s));
        scheduleNext();
      }, 600 + 1150 + 150 + 750 + 1500 + 1000);
    }

    schedule(playStory, 2600);

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, success, connections, itemById, orbitalById, locationById, angleMVs]);

  return story;
}

/* =========================================================
   BACKGROUND LAYER — stars, nebula, glow
========================================================= */

function Nebula({ reduced }) {
  const clouds = useMemo(
    () => [
      { x: "16%", y: "22%", size: "36%", color: "rgba(88,28,135,0.11)" },
      { x: "80%", y: "62%", size: "42%", color: "rgba(30,64,175,0.08)" },
      { x: "54%", y: "32%", size: "28%", color: "rgba(14,116,144,0.05)" },
    ],
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {clouds.map((cloud, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-[110px]"
          style={{
            left: cloud.x,
            top: cloud.y,
            width: cloud.size,
            height: cloud.size,
            transform: "translate(-50%, -50%)",
            background: cloud.color,
          }}
          animate={reduced ? {} : { x: [0, 18, -14, 0], y: [0, -14, 10, 0] }}
          transition={{ duration: 55 + i * 14, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function Stars({ reduced }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        x: random(0, 100),
        y: random(0, 100),
        size: random(0.5, 1.6),
        opacity: random(0.06, 0.4),
        duration: random(3, 8),
        delay: random(0, 6),
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0">
      {stars.map((s) => (
        <motion.span
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size }}
          initial={{ opacity: s.opacity }}
          animate={reduced ? {} : { opacity: [s.opacity, s.opacity + 0.25, s.opacity] }}
          transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function BackgroundLayer({ springX, springY, reduced }) {
  const px = useTransform(springX, (v) => v * 6);
  const py = useTransform(springY, (v) => v * 4);
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      style={{ x: reduced ? 0 : px, y: reduced ? 0 : py }}
    >
      <Nebula reduced={reduced} />
      <Stars reduced={reduced} />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px]"
        style={{ background: "rgba(76,29,149,0.07)" }}
      />
    </motion.div>
  );
}

/* =========================================================
   MIDGROUND — orbital paths + faint hero path
========================================================= */

function OrbitalPaths({ orbitals, reduced }) {
  return (
    <motion.svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ zIndex: 2 }}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 2, delay: 0.7 }}
    >
      {orbitals.map((o) => (
        <ellipse
          key={o.id}
          cx={o.cx}
          cy={o.cy}
          rx={o.rx}
          ry={o.ry}
          transform={`rotate(${o.rotate} ${o.cx} ${o.cy})`}
          fill="none"
          stroke="rgba(180,190,235,0.1)"
          strokeWidth="0.12"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </motion.svg>
  );
}

function HeroPath({ reduced }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ zIndex: 1 }}
    >
      <motion.path
        d="M -5 42 C 10 30, 18 52, 33 40 S 54 24, 72 34"
        fill="none"
        stroke="rgba(139,124,246,0.1)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 2, delay: 0.6 }}
      />
    </svg>
  );
}

/* =========================================================
   ITEM + LOCATION NODES
========================================================= */

function OrbitItem({ item, orbital, angleMV, springX, springY, reduced, active, introDelay }) {
  const Icon = item.icon;
  const x = useTransform(angleMV, (v) => `${orbitPoint(orbital, v + item.phase).x}%`);
  const y = useTransform(angleMV, (v) => `${orbitPoint(orbital, v + item.phase).y}%`);
  const mult = 10 + item.depth * 10;
  const px = useTransform(springX, (v) => v * mult);
  const py = useTransform(springY, (v) => v * mult * 0.7);
  const blur = Math.max(0, (1 - item.depth) * 1.6);
  const baseOpacity = 0.16 + item.depth * 0.24;
  const size = 26 + item.depth * 10;

  return (
    <motion.div
      className="absolute"
      style={{
        left: x,
        top: y,
        x: reduced ? 0 : px,
        y: reduced ? 0 : py,
        translateX: "-50%",
        translateY: "-50%",
        zIndex: 5 + Math.round(item.depth * 5),
        filter: blur ? `blur(${blur}px)` : undefined,
      }}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 1.2, delay: introDelay }}
    >
      <motion.div
        animate={{
          opacity: active ? 0.95 : baseOpacity,
          scale: active ? 1.18 : 1,
          boxShadow: active ? "0 0 18px rgba(196,181,253,0.55)" : "0 0 0 rgba(0,0,0,0)",
        }}
        transition={{ duration: active ? 0.5 : 1.3 }}
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-xl border border-white/[0.08] bg-black/20 backdrop-blur-sm"
      >
        <Icon className="h-[42%] w-[42%] text-violet-200" strokeWidth={1.3} />
      </motion.div>
    </motion.div>
  );
}

function LocationNode({ location, springX, springY, reduced, active, compact, introDelay }) {
  const mult = 6 + location.depth * 6;
  const px = useTransform(springX, (v) => v * mult);
  const py = useTransform(springY, (v) => v * mult * 0.7);

  return (
    <motion.div
      className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
      style={{
        left: `${location.x}%`,
        top: `${location.y}%`,
        x: reduced ? 0 : px,
        y: reduced ? 0 : py,
        zIndex: 6,
      }}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 1.4, delay: introDelay }}
    >
      <motion.div
        animate={{
          opacity: active ? 1 : location.baseline,
          scale: active ? 1.6 : 1,
          boxShadow: active ? "0 0 10px rgba(224,224,255,0.85)" : "0 0 0 rgba(0,0,0,0)",
        }}
        transition={{ duration: active ? 0.4 : 0.9 }}
        className="mx-auto h-1.5 w-1.5 rounded-full bg-white"
      />
      {!compact && (
        <motion.div
          animate={{ opacity: active ? 0.85 : location.baseline * 0.8 }}
          transition={{ duration: active ? 0.4 : 0.9 }}
          className="mt-1 whitespace-nowrap text-[9px] font-medium tracking-[0.18em] text-slate-300"
        >
          {location.label}
        </motion.div>
      )}
    </motion.div>
  );
}

/* =========================================================
   STORY OVERLAY — the line drawing in, the spark, the match label
========================================================= */

function StoryOverlay({ story, compact }) {
  if (!story) return null;
  const { phase, startPoint, endPoint } = story;

  const showLine = phase !== "detect";
  const showSpark = phase === "spark";
  const showPulse = phase === "spark" || phase === "match";
  const showLabel = phase === "match" && !compact;
  const fading = phase === "settle";
  const midX = (startPoint.x + endPoint.x) / 2;
  const midY = (startPoint.y + endPoint.y) / 2;

  return (
    <>
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ zIndex: 9 }}
      >
        {showLine && (
          <motion.line
            x1={startPoint.x}
            y1={startPoint.y}
            x2={endPoint.x}
            y2={endPoint.y}
            stroke="rgba(216,224,255,0.85)"
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: fading ? 0 : 0.85 }}
            transition={{
              pathLength: { duration: 1.1, ease: "easeInOut" },
              opacity: { duration: fading ? 1.1 : 0.4 },
            }}
          />
        )}
        {showSpark && (
          <motion.circle
            r={0.9}
            fill="#f5f6ff"
            initial={{ cx: startPoint.x, cy: startPoint.y, opacity: 0 }}
            animate={{
              cx: [startPoint.x, endPoint.x],
              cy: [startPoint.y, endPoint.y],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
          />
        )}
        {showPulse && (
          <motion.circle
            cx={endPoint.x}
            cy={endPoint.y}
            r={0.6}
            fill="none"
            stroke="rgba(226,232,255,0.9)"
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
            initial={{ opacity: 0, r: 0.6 }}
            animate={{ opacity: [0, 0.9, 0], r: [0.6, 5, 6] }}
            transition={{ duration: 0.9 }}
          />
        )}
      </svg>
      <AnimatePresence>
        {showLabel && (
          <motion.div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.25em] text-violet-200/80"
            style={{ left: `${midX}%`, top: `${midY - 3}%`, zIndex: 10 }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 0.85, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.5 }}
          >
            Possible match
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* =========================================================
   SUCCESS FLASH
========================================================= */

function SuccessFlash({ success }) {
  return (
    <AnimatePresence>
      {success && (
        <motion.div
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.45, 0] }}
          transition={{ duration: 0.8 }}
          style={{
            background: "radial-gradient(circle at center, rgba(196,181,253,0.4), transparent 65%)",
            zIndex: 50,
          }}
        />
      )}
    </AnimatePresence>
  );
}

/* =========================================================
   SCENE BODY — everything that depends on the compact scene
========================================================= */

function SceneBody({ compact, reduced, success, springX, springY }) {
  const scene = useMemo(() => buildScene(compact), [compact]);
  const { orbitals, items, locations, connections } = scene;

  const orbitalById = useMemo(() => Object.fromEntries(orbitals.map((o) => [o.id, o])), [orbitals]);
  const itemById = useMemo(() => Object.fromEntries(items.map((it) => [it.key, it])), [items]);
  const locationById = useMemo(
    () => Object.fromEntries(locations.map((l) => [l.key, l])),
    [locations],
  );

  const angleMVs = useOrbitalAngles(orbitals, reduced);
  const story = useNetworkStory({
    connections,
    itemById,
    orbitalById,
    locationById,
    angleMVs,
    reduced,
    success,
  });
  const meteors = useMemo(() => (reduced ? [] : buildMeteors(compact ? 5 : 9)), [reduced, compact]);

  const [rippleKey, setRippleKey] = useState(null);

  useEffect(() => {
    if (reduced || success || locations.length === 0) return undefined;
    let t;
    const loop = () => {
      t = setTimeout(
        () => {
          if (Math.random() < 0.5) {
            const loc = locations[Math.floor(Math.random() * locations.length)];
            setRippleKey(loc.key);
            setTimeout(() => setRippleKey((k) => (k === loc.key ? null : k)), 850);
          }
          loop();
        },
        random(10000, 17000),
      );
    };
    loop();
    return () => clearTimeout(t);
  }, [reduced, success, locations]);

  const isItemActive = (key) =>
    !!story && (story.fromKey === key || (story.kind === "item-item" && story.toKey === key));
  const isLocationActive = (key) =>
    (!!story && story.kind !== "item-item" && story.toKey === key) || rippleKey === key;

  return (
    <>
      {!compact && <HeroPath reduced={reduced} />}
      <OrbitalPaths orbitals={orbitals} reduced={reduced} />

      {!success &&
        meteors.map((m) => <Meteor key={m.id} meteor={m} />)}

      {!success &&
        items.map((item, i) => (
          <OrbitItem
            key={item.key}
            item={item}
            orbital={orbitalById[item.orbital]}
            angleMV={angleMVs[item.orbital]}
            springX={springX}
            springY={springY}
            reduced={reduced}
            active={isItemActive(item.key)}
            introDelay={1.3 + i * 0.16}
          />
        ))}

      {!success &&
        locations.map((loc, i) => (
          <LocationNode
            key={loc.key}
            location={loc}
            springX={springX}
            springY={springY}
            reduced={reduced}
            active={isLocationActive(loc.key)}
            compact={compact}
            introDelay={1.6 + i * 0.14}
          />
        ))}

      {!success && <StoryOverlay story={story} compact={compact} />}
    </>
  );
}

/* =========================================================
   BREAKPOINT
========================================================= */

function useIsCompact() {
  const [compact, setCompact] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 1023px)").matches : false,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const handler = (e) => setCompact(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return compact;
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function GalaxyScene({ reduced = false, success = false }) {
  const compact = useIsCompact();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 30, damping: 20 });
  const springY = useSpring(rawY, { stiffness: 30, damping: 20 });

  useEffect(() => {
    if (reduced) return undefined;
    const move = (e) => {
      rawX.set(e.clientX / window.innerWidth - 0.5);
      rawY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => window.removeEventListener("mousemove", move);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#05050a]">
      <BackgroundLayer springX={springX} springY={springY} reduced={reduced} />
      <SceneBody
        key={compact ? "compact" : "desktop"}
        compact={compact}
        reduced={reduced}
        success={success}
        springX={springX}
        springY={springY}
      />
      <SuccessFlash success={success} />
    </div>
  );
}
