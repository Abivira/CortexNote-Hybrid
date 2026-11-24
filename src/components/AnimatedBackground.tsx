import React, { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  pulseSpeed: number;
}

export const AnimatedBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Real-time scroll state for dynamic color shifting & shadow following
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, currentY / maxScroll));
      
      setScrollProgress(progress);
    };

    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Neural Particle Mesh Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle nodes
    const colors = [
      'rgba(140, 69, 255, ',  // Electric Violet
      'rgba(212, 56, 255, ',  // Neon Magenta
      'rgba(168, 85, 247, ',  // Bright Purple
      'rgba(6, 182, 212, ',   // Cyber Cyan
    ];

    const particleCount = Math.min(70, Math.floor((width * height) / 20000));
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: Math.random() * 2 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: Math.random() * 0.5 + 0.25,
        pulseSpeed: Math.random() * 0.02 + 0.01,
      });
    }

    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.02;

      // Draw connection lines
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 140) {
            const lineAlpha = (1 - dist / 140) * 0.22;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(168, 85, 247, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const currentAlpha = p.alpha + Math.sin(time + p.x) * 0.15;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${Math.max(0.1, currentAlpha)})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(140, 69, 255, 0.7)';
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Compute dynamic hue that evolves as user scrolls
  // 0% -> 270 (Electric Violet), 50% -> 295 (Magenta/Pink), 100% -> 260 (Deep Indigo/Amethyst)
  const dynamicHue = Math.round(270 + Math.sin(scrollProgress * Math.PI) * 28);
  const dynamicHue2 = Math.round(290 + Math.cos(scrollProgress * Math.PI) * 35);

  // Vertical position for the scroll-following purple shadow orb
  // Moves smoothly down the screen as user scrolls
  const followerY = Math.min(85, Math.max(15, scrollProgress * 70 + 15));

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      
      {/* 1. PRIMARY SCROLL-FOLLOWING PURPLE SHADOW ORB */}
      {/* This orb smoothly tracks your scroll progress and shifts its color! */}
      <div 
        className="absolute left-1/2 -translate-x-1/2 w-[850px] h-[750px] rounded-full blur-[130px] transition-all duration-700 ease-out pointer-events-none"
        style={{
          top: `${followerY}%`,
          background: `radial-gradient(circle, hsla(${dynamicHue}, 90%, 58%, 0.45) 0%, hsla(${dynamicHue2}, 85%, 35%, 0.5) 45%, transparent 70%)`,
          transform: `translate(-50%, -50%) scale(${1 + scrollProgress * 0.25})`,
        }}
      />

      {/* 2. SECONDARY TRAILING ORB (Right Side) */}
      <div 
        className="absolute right-0 w-[600px] h-[600px] rounded-full blur-[150px] transition-all duration-1000 ease-out pointer-events-none"
        style={{
          top: `${(1 - scrollProgress) * 60 + 10}%`,
          background: `radial-gradient(circle, hsla(${dynamicHue2}, 95%, 60%, 0.35) 0%, hsla(270, 80%, 25%, 0.5) 50%, transparent 70%)`,
        }}
      />

      {/* 3. TERTIARY DRIFTING ORB (Left Side) */}
      <div 
        className="absolute left-[-10%] w-[650px] h-[650px] rounded-full blur-[160px] transition-all duration-1000 ease-out pointer-events-none"
        style={{
          top: `${scrollProgress * 50 + 25}%`,
          background: `radial-gradient(circle, hsla(${dynamicHue - 15}, 85%, 55%, 0.3) 0%, hsla(240, 75%, 25%, 0.4) 50%, transparent 70%)`,
        }}
      />

      {/* 4. INTERACTIVE MOUSE-FOLLOWING SPOTLIGHT */}
      {mousePos.x > 0 && (
        <div 
          className="absolute w-[500px] h-[500px] rounded-full blur-[100px] transition-transform duration-200 ease-out pointer-events-none opacity-40"
          style={{
            left: `${mousePos.x}px`,
            top: `${mousePos.y}px`,
            transform: 'translate(-50%, -50%)',
            background: 'radial-gradient(circle, rgba(168, 85, 247, 0.45) 0%, rgba(140, 69, 255, 0.15) 50%, transparent 70%)',
          }}
        />
      )}

      {/* 5. INTERACTIVE NEURAL MESH PARTICLES CANVAS */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-75" />

      {/* 6. PERSPECTIVE CYBER GRID OVERLAY */}
      <div 
        className="absolute inset-0 opacity-[0.14] pointer-events-none transition-opacity duration-500"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.18) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.18) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          maskImage: 'radial-gradient(ellipse 95% 80% at 50% 50%, black 40%, transparent 85%)',
          WebkitMaskImage: 'radial-gradient(ellipse 95% 80% at 50% 50%, black 40%, transparent 85%)',
        }}
      />

      {/* 7. DYNAMIC SCROLL PROGRESS INDICATOR (Slim top edge line) */}
      <div 
        className="fixed top-0 left-0 h-[2px] bg-gradient-to-r from-[#8C45FF] via-[#D438FF] to-cyan-400 z-50 transition-all duration-150"
        style={{ width: `${Math.round(scrollProgress * 100)}%` }}
      />

    </div>
  );
};
