import { useCallback, useEffect, useRef } from "react";

interface LightBulbProps {
  viewMode: "HOME" | "ARTICLE";
  onPullDown: () => void;
  onPositionUpdate: (x: number, y: number) => void;
}

export const LightBulb: React.FC<LightBulbProps> = ({
  viewMode,
  onPullDown,
  onPositionUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitBoxRef = useRef<HTMLDivElement>(null);

  // Mutable Physics State
  const physics = useRef({
    origin: { x: 0, y: 0 },
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    dragging: false,
    targetLen: 0,
    scrollY: 0,
    isBackground: false,
  });

  // Physics Config
  const CFG = {
    gravity: 0.85,
    damping: 0.75,
    tension: 0.9,
    cordColor: "#222",
    hitSize: 140, // Larger hit area
  };

  // --- LOGIC: SCROLL HANDLER ---
  useEffect(() => {
    const handleScroll = () => {
      physics.current.scrollY = window.scrollY;

      const isScrolled = window.scrollY > 150;
      const inArticle = viewMode === "ARTICLE";

      // Determine Z-Index State
      let zIndex = "50";

      if (!inArticle && isScrolled) {
        // Background Mode: Visible but behind cards
        zIndex = "15";
        physics.current.isBackground = true;
      } else {
        // Foreground Mode: Topmost
        zIndex = "50";
        physics.current.isBackground = false;
      }

      if (canvasRef.current) canvasRef.current.style.zIndex = zIndex;
      if (hitBoxRef.current) hitBoxRef.current.style.zIndex = zIndex;
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [viewMode]);

  // --- LOGIC: INIT & RESIZE ---
  useEffect(() => {
    const init = () => {
      if (!canvasRef.current) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvasRef.current.width = w;
      canvasRef.current.height = h;
      physics.current.origin = { x: w / 2, y: 0 };

      if (physics.current.pos.x === 0) {
        physics.current.pos = { x: w / 2, y: h * 0.3 };
      }
    };
    init();
    window.addEventListener("resize", init);
    return () => window.removeEventListener("resize", init);
  }, []);

  // --- LOGIC: PHYSICS LOOP ---
  useEffect(() => {
    let frameId: number;

    const loop = () => {
      const cvs = canvasRef.current;
      const ctx = cvs?.getContext("2d");
      if (!cvs || !ctx) return;

      const { width, height } = cvs;
      const p = physics.current;

      // 1. Determine Target Cord Length
      let targetLen = height * 0.35; // Default Home Length
      if (viewMode === "ARTICLE") {
        targetLen = 80; // Retracted
      } else {
        // Scroll Retraction
        const scrollFactor = Math.min(p.scrollY / 600, 1);
        // Shorten by 60% when scrolled
        targetLen = height * 0.35 - scrollFactor * (height * 0.2);
      }

      // 2. Integrate Physics
      if (!p.dragging) {
        const dx = p.pos.x - p.origin.x;
        const dy = p.pos.y - p.origin.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);

        const force = (dist - targetLen) * CFG.tension;
        p.vel.x -= Math.cos(angle) * force;
        p.vel.y -= Math.sin(angle) * force;
        p.vel.y += CFG.gravity;

        p.pos.x += p.vel.x;
        p.pos.y += p.vel.y;
        p.vel.x *= CFG.damping;
        p.vel.y *= CFG.damping;
      }

      // 3. Update Hitbox DOM
      if (hitBoxRef.current) {
        const offset = CFG.hitSize / 2;
        hitBoxRef.current.style.transform = `translate(${p.pos.x - offset}px, ${
          p.pos.y - offset
        }px)`;
      }

      // 4. Sync Position
      onPositionUpdate(p.pos.x, p.pos.y);

      // 5. Render
      ctx.clearRect(0, 0, width, height);

      // Cord
      ctx.beginPath();
      ctx.moveTo(p.origin.x, p.origin.y);
      ctx.lineTo(p.pos.x, p.pos.y);
      ctx.strokeStyle = CFG.cordColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bulb Transform
      ctx.save();
      ctx.translate(p.pos.x, p.pos.y);
      const rot =
        Math.atan2(p.pos.y - p.origin.y, p.pos.x - p.origin.x) - Math.PI / 2;
      ctx.rotate(rot);

      // -- BLACK BACKDROP (Dynamic based on scroll) --
      // This prevents text from bleeding through the bulb when scrolled
      const scrollOpacity = Math.min(p.scrollY / 200, 1); // Fades in as you scroll
      const backdrop = ctx.createRadialGradient(0, 20, 0, 0, 20, 60);
      backdrop.addColorStop(0, `rgba(0, 0, 0, ${0.95 * scrollOpacity})`);
      backdrop.addColorStop(0.6, `rgba(0, 0, 0, ${0.8 * scrollOpacity})`);
      backdrop.addColorStop(1, `rgba(0, 0, 0, 0)`);

      ctx.fillStyle = backdrop;
      ctx.beginPath();
      ctx.arc(0, 20, 70, 0, Math.PI * 2);
      ctx.fill();

      // -- BULB ART --

      // Glow
      const glow = ctx.createRadialGradient(0, 20, 0, 0, 20, 120);
      glow.addColorStop(0, "rgba(60, 100, 255, 0.8)");
      glow.addColorStop(0.2, "rgba(60, 100, 255, 0.2)");
      glow.addColorStop(1, "rgba(60, 100, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-100, -80, 200, 250);

      // Glass Body
      ctx.beginPath();
      ctx.moveTo(-15, -45);
      ctx.bezierCurveTo(-15, -20, -42, -10, -42, 25);
      ctx.arc(0, 25, 42, Math.PI, 0, true);
      ctx.bezierCurveTo(42, -10, 15, -20, 15, -45);
      ctx.closePath();

      // Glass gradient
      const glassGrad = ctx.createLinearGradient(-20, -20, 20, 50);
      glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.4)");
      glassGrad.addColorStop(0.5, "rgba(200, 220, 255, 0.1)");
      glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.2)");
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Rim Light
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Socket
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(-16, -45, 32, 26);
      // Threads
      ctx.strokeStyle = "#444";
      ctx.beginPath();
      ctx.moveTo(-16, -40);
      ctx.lineTo(16, -35);
      ctx.moveTo(-16, -32);
      ctx.lineTo(16, -27);
      ctx.stroke();

      // Filament Structure
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -15);
      ctx.lineTo(-5, 15);
      ctx.moveTo(8, -15);
      ctx.lineTo(5, 15);
      ctx.stroke();

      // Glowing Filament
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#0055ff";
      ctx.strokeStyle = "#99bbff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 15);
      ctx.lineTo(-2, 10);
      ctx.lineTo(2, 10);
      ctx.lineTo(5, 15);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.restore();

      frameId = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(frameId);
  }, [viewMode, onPositionUpdate]);

  // --- INTERACTION HANDLERS ---

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    physics.current.dragging = true;
    if (hitBoxRef.current) hitBoxRef.current.style.cursor = "grabbing";
  }, []);

  const handleMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (physics.current.dragging) {
        e.preventDefault(); // Prevent scroll while dragging
        const clientX =
          "touches" in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
        const clientY =
          "touches" in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

        physics.current.pos = { x: clientX, y: clientY };
        physics.current.vel = { x: 0, y: 0 };

        // Pull down hint
        if (viewMode === "ARTICLE") {
          const show = clientY > 300;
          document.dispatchEvent(
            new CustomEvent("hint-toggle", { detail: show })
          );
        }
      }
    },
    [viewMode]
  );

  const handleEnd = useCallback(() => {
    if (physics.current.dragging) {
      if (viewMode === "ARTICLE" && physics.current.pos.y > 300) {
        onPullDown();
      }
    }
    physics.current.dragging = false;
    if (hitBoxRef.current) hitBoxRef.current.style.cursor = "grab";
    document.dispatchEvent(new CustomEvent("hint-toggle", { detail: false }));
  }, [viewMode, onPullDown]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleEnd);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
    };
  }, [handleMove, handleEnd]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full pointer-events-none transition-opacity duration-500"
      />
      <div
        ref={hitBoxRef}
        className="fixed top-0 left-0 rounded-full z-50 cursor-grab touch-none"
        style={{ width: CFG.hitSize, height: CFG.hitSize }}
        onMouseDown={handleStart}
        onTouchStart={handleStart}
      />
    </>
  );
};
