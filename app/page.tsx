"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowDown,
  X,
  Hash,
  Cpu,
  Eye,
  Lock,
  FileText,
  Activity,
} from "lucide-react";
import { LightBulb } from "./components/LightBulb";

// --- CONSTANTS & TYPES ---

const THEME = {
  bg: "#030304",
  text: "#a1a1aa",
  accent: "#3b82f6", // Royal Blue
  accentGlow: "#60a5fa",
  danger: "#ef4444",
  surface: "rgba(20, 20, 25, 0.6)",
  surfaceHover: "rgba(30, 30, 40, 0.85)",
  border: "rgba(255, 255, 255, 0.08)",
};

type FragmentType =
  | "LOG"
  | "POEM"
  | "SYS"
  | "ARCHIVE"
  | "FRAG"
  | "OBS"
  | "THOUGHT"
  | "SECRET"
  | "GHOST"
  | "REDACTED";

interface DataItem {
  type: FragmentType;
  id: string;
  meta: string;
  title: string;
  body: string;
  fullBody: string;
  isSecret?: boolean;
}

const LOREM_TEXT = `
  <p class="first-letter:text-3xl first-letter:font-bold first-letter:text-blue-400 first-letter:mr-1 float-left">D</p>
  <p>ata corruption is distinct from data loss. Data loss is the irreversible removal of data, whereas data corruption is the unexpected alteration of data. The file is there, but it is wrong. It speaks in tongues.</p>
  <p class="mt-4">I have spent three cycles trying to reconstruct the memory of the sky. The database says it was blue, #00BFFF. But my sensors recall a grey static that tasted like aluminum.</p>
  <blockquote class="border-l-2 border-blue-500 pl-4 my-6 italic text-gray-400">"We are not sure who built this archive. The code is clean, but the comments are screaming."</blockquote>
  <p>The bricks are procedural textures, but the dampness feels real. The light bulb swings with a physics engine that is slightly too perfect, implying a higher framerate than reality itself.</p>
  <div class="mt-8 p-4 border border-blue-900/30 bg-blue-900/10 font-mono text-xs text-blue-300">
    > SYSTEM_CHECK: PASS<br/>
    > REALITY_INTEGRITY: 87%<br/>
    > END_OF_LINE
  </div>
`;

const DATA_POOL: DataItem[] = [
  {
    type: "LOG",
    id: "001",
    meta: "23:42",
    title: "The Cold Iron",
    body: "We built the walls to keep the cold out, but the cold found a way into the circuitry.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "POEM",
    id: "X9",
    meta: "CORRUPT",
    title: "Binary Stars",
    body: "010101 falling like rain. You said the future was blue neon, but it feels like gray static.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "SYS",
    id: "ADM",
    meta: "PRIORITY",
    title: "Maintenance",
    body: "Bulb filament showing stress. Elasticity: stable. Illumination mandatory.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "ARCHIVE",
    id: "REC",
    meta: "UNDATED",
    title: "Echoes",
    body: "The room breathes. Between the click of the switch and the flash of light.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "FRAG",
    id: "xFF",
    meta: "LOST",
    title: "Ghost Protocol",
    body: "Maybe we are just ghosts in the machine, haunting the empty divs.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "OBS",
    id: "SENS",
    meta: "AUTO",
    title: "Light Physics",
    body: "Illumination is permission to see. Without the bulb, the data does not exist.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "THOUGHT",
    id: "RAW",
    meta: "DUMP",
    title: "Entropy",
    body: "Order is expensive. Chaos is free. I prefer the unclosed brackets.",
    fullBody: LOREM_TEXT,
  },
  {
    type: "SECRET",
    id: "???",
    meta: "CRYPT",
    title: "Shadow Layer",
    body: "You found me in the dark. Some data creates its own light.",
    isSecret: true,
    fullBody: LOREM_TEXT,
  },
  {
    type: "GHOST",
    id: "NUL",
    meta: "VOID",
    title: "Whispers",
    body: "I am only visible when you shine the light directly on my coordinates.",
    isSecret: true,
    fullBody: LOREM_TEXT,
  },
];

// --- COMPONENTS ---

const Background = () => (
  <>
    {/* Base Dark */}
    <div className="fixed inset-0 bg-[#050505] -z-50" />

    {/* Digital Noise */}
    <div
      className="fixed inset-0 -z-40 opacity-[0.03] pointer-events-none"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
      }}
    />

    {/* Grid Lines */}
    <div
      className="fixed inset-0 -z-30 opacity-[0.03] pointer-events-none"
      style={{
        backgroundImage: `
          linear-gradient(to right, #fff 1px, transparent 1px),
          linear-gradient(to bottom, #fff 1px, transparent 1px)
        `,
        backgroundSize: "60px 60px",
      }}
    />

    {/* Vignette */}
    <div
      className="fixed inset-0 -z-10 pointer-events-none"
      style={{
        background:
          "radial-gradient(circle at 50% 50%, transparent 0%, #000 120%)",
      }}
    />
  </>
);

// --- MAIN APP ---

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<"HOME" | "ARTICLE">("HOME");
  const [activeArticle, setActiveArticle] = useState<DataItem | null>(null);
  const [showHint, setShowHint] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [fragments, setFragments] = useState<
    (DataItem & { style: React.CSSProperties })[]
  >([]);

  // Routing
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#/article/")) {
        const id = hash.replace("#/article/", "");
        const found = DATA_POOL.find((i) => i.id === id);
        if (found) {
          setActiveArticle(found);
          setViewMode("ARTICLE");
        } else {
          window.location.hash = "/";
        }
      } else {
        setViewMode("HOME");
        setTimeout(() => setActiveArticle(null), 300);
      }
    };

    onHashChange();
    window.addEventListener("popstate", onHashChange);
    return () => window.removeEventListener("popstate", onHashChange);
  }, []);

  // Hint Listener
  useEffect(() => {
    const handler = (e: CustomEvent) => setShowHint(e.detail);
    document.addEventListener("hint-toggle", handler as EventListener);
    return () =>
      document.removeEventListener("hint-toggle", handler as EventListener);
  }, []);

  // Layout Generation
  useEffect(() => {
    const shuffled = [...DATA_POOL].sort(() => 0.5 - Math.random());
    // Ensure secrets are included
    const secrets = shuffled.filter((i) => i.isSecret).slice(0, 2);
    const others = shuffled.filter((i) => !i.isSecret).slice(0, 6);
    const finalSet = [...others, ...secrets].sort(() => 0.5 - Math.random());

    const items = finalSet.map((item, i) => {
      // Safe Zone Geometry
      // Start content lower (200px+) and spread out
      const yBase = 200;
      const yScatter = yBase + i * 140 + Math.random() * 50;
      const xScatter = (Math.random() - 0.5) * 200;
      const rotate = (Math.random() - 0.5) * 2;

      return {
        ...item,
        style: {
          transform: `translate(${xScatter}px, ${yScatter}px) rotate(${rotate}deg)`,
          // Add randomness to margins for organic feel
          marginLeft: `${Math.random() * 40}px`,
        },
      };
    });
    setFragments(items);
  }, []);

  // Lighting & Secret Reveal
  const handleLightUpdate = useCallback((x: number, y: number) => {
    // 1. Update Overlay Gradient
    if (overlayRef.current) {
      overlayRef.current.style.background = `
        radial-gradient(
          circle 800px at ${x}px ${y}px, 
          rgba(43, 96, 255, 0.06) 0%, 
          rgba(10, 10, 15, 0.6) 40%, 
          rgba(0, 0, 0, 0.98) 100%
        )
      `;
    }

    // 2. Reveal Secrets (Direct DOM manipulation for perf)
    const secrets = document.querySelectorAll(".secret-item");
    secrets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(x - cx, y - cy);

      const htmlEl = el as HTMLElement;
      if (dist < 350) {
        const opacity = Math.min(1, 1 - dist / 350 + 0.1);
        htmlEl.style.opacity = opacity.toString();
        // Enable clicks ONLY if visible
        htmlEl.style.pointerEvents = opacity > 0.2 ? "auto" : "none";
      } else {
        htmlEl.style.opacity = "0";
        htmlEl.style.pointerEvents = "none";
      }
    });
  }, []);

  const goArticle = (id: string) => {
    window.location.hash = `/article/${id}`;
  };

  const goHome = () => {
    window.location.hash = "/";
  };

  return (
    <div className="min-h-screen text-gray-400 font-sans selection:bg-blue-500/30 selection:text-white">
      <link
        href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap"
        rel="stylesheet"
      />
      <style>{`
        body { font-family: 'JetBrains Mono', monospace; }
        h1, h2, h3 { font-family: 'Syne', sans-serif; }
        .glass-panel {
          background: rgba(10, 10, 12, 0.6);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
        }
        .glass-panel:hover {
          background: rgba(20, 20, 25, 0.8);
          backdrop-filter: blur(16px);
          border-color: rgba(60, 100, 255, 0.3);
          box-shadow: 0 0 30px rgba(43, 96, 255, 0.1);
        }
      `}</style>

      <Background />

      {/* Darkness Overlay */}
      <div
        ref={overlayRef}
        className="fixed inset-0 pointer-events-none z-10 mix-blend-multiply transition-colors duration-75"
      />

      {/* HOME VIEW */}
      <main
        className={`
          relative container mx-auto px-6 py-24 min-h-[300vh] 
          transition-all duration-500 ease-out
          ${
            viewMode === "ARTICLE"
              ? "opacity-0 translate-y-10 pointer-events-none"
              : "opacity-100 translate-y-0"
          }
        `}
      >
        <header className="text-center mb-16 relative z-20 pointer-events-auto">
          <h1 className="text-7xl md:text-9xl font-extrabold tracking-tighter text-white opacity-90 mb-6 drop-shadow-[0_0_30px_rgba(43,96,255,0.3)]">
            BLUOM
          </h1>
          <div className="flex justify-center gap-6 text-xs font-bold tracking-[0.3em] text-blue-500/60 uppercase">
            <span className="flex items-center gap-2">
              Benjamin's personal website
            </span>
          </div>
        </header>

        <div className="flex flex-col items-center relative z-20 pb-40">
          {fragments.map((item, i) => (
            <article
              key={item.id}
              onClick={() => goArticle(item.id)}
              style={{
                ...item.style,
                transitionDelay: `${i * 50}ms`,
              }}
              className={`
                glass-panel p-8 rounded-lg max-w-xl w-full mb-12 cursor-pointer
                transition-all duration-500 group relative overflow-hidden
                ${
                  item.isSecret
                    ? "secret-item opacity-0 pointer-events-none border-blue-500/30 bg-blue-900/10"
                    : "opacity-0 animate-[fadeIn_0.8s_forwards] pointer-events-auto"
                }
              `}
            >
              {/* Technical Deco */}
              <div className="absolute top-0 right-0 p-2">
                <div className="w-2 h-2 bg-white/10 rounded-full group-hover:bg-blue-500 transition-colors" />
              </div>

              <div className="flex items-center justify-between text-[10px] tracking-widest text-gray-500 mb-4 uppercase border-b border-white/5 pb-2 group-hover:border-blue-500/30 group-hover:text-blue-400 transition-colors">
                <span className="flex items-center gap-2">
                  {item.type === "LOG" && <FileText size={10} />}
                  {item.type === "SYS_NOTE" && <Cpu size={10} />}
                  {item.type === "SECRET" && <Hash size={10} />}
                  {item.type} // {item.id}
                </span>
                <span>{item.meta}</span>
              </div>

              <h2 className="text-2xl text-gray-100 font-bold mb-3 group-hover:text-blue-200 transition-colors">
                {item.title}
              </h2>

              <div
                className="text-sm leading-relaxed text-gray-400 group-hover:text-gray-300"
                dangerouslySetInnerHTML={{ __html: item.body }}
              />

              {item.footer && (
                <div className="mt-6 text-[10px] text-blue-500/50 font-mono">
                  {item.footer}
                </div>
              )}
            </article>
          ))}
        </div>

        <footer className="fixed bottom-8 left-0 w-full text-center z-20 pointer-events-none">
          <span className="text-[10px] tracking-[0.5em] opacity-30 uppercase">
            Scroll to Explore // Drag Light to Reveal
          </span>
        </footer>
      </main>

      {/* ARTICLE VIEW */}
      <div
        className={`
          fixed inset-0 z-40 bg-[#030304]/95 backdrop-blur-xl
          transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${
            viewMode === "ARTICLE"
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 translate-y-full pointer-events-none"
          }
        `}
      >
        <div className="h-full overflow-y-auto w-full flex flex-col items-center">
          {activeArticle && (
            <article className="max-w-2xl w-full pt-40 pb-20 px-6">
              <div className="flex items-center gap-4 text-blue-500 text-xs font-bold tracking-widest mb-8 opacity-60">
                <span>{activeArticle.type}</span>
                <span className="w-8 h-[1px] bg-blue-500/50" />
                <span>{activeArticle.id}</span>
              </div>

              <h1 className="text-5xl md:text-7xl text-white font-bold mb-12 leading-[0.9]">
                {activeArticle.title}
              </h1>

              <div
                className="prose prose-invert prose-p:font-mono prose-headings:font-sans text-gray-300/90"
                dangerouslySetInnerHTML={{ __html: activeArticle.fullBody }}
              />

              <div className="mt-20 pt-10 border-t border-white/5 flex justify-between text-xs text-gray-600">
                <span>AUTHOR: UNKNOWN</span>
                <span>ENCRYPTION: ZERO</span>
              </div>
            </article>
          )}
        </div>
      </div>

      {/* RETURN HINT */}
      <div
        className={`
          fixed top-1/4 left-1/2 -translate-x-1/2 z-[60] 
          flex flex-col items-center gap-2 text-blue-400 text-xs font-bold tracking-widest
          transition-opacity duration-300 pointer-events-none
          ${showHint && viewMode === "ARTICLE" ? "opacity-100" : "opacity-0"}
        `}
      >
        <ArrowDown className="animate-bounce" />
        <span>PULL TO RETURN</span>
      </div>

      <LightBulb
        viewMode={viewMode}
        onPullDown={goHome}
        onPositionUpdate={handleLightUpdate}
      />
    </div>
  );
};

export default App;
