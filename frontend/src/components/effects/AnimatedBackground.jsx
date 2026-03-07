import { useEffect, useRef } from "react";

function AnimatedBackground({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return undefined;
    }

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let running = true;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const connectionDistance = 140;

    const random = (min, max) => Math.random() * (max - min) + min;
    const particleCountForScreen = () => (window.innerWidth < 768 ? 40 : 100);

    let particles = [];

    const createParticle = () => ({
      x: random(0, width),
      y: random(0, height),
      velocityX: random(-0.25, 0.25),
      velocityY: random(-0.2, 0.2),
      radius: random(1.2, 2.6),
      opacity: random(0.22, 0.7),
    });

    const setupParticles = () => {
      particles = Array.from({ length: particleCountForScreen() }, createParticle);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      setupParticles();
    };

    const drawParticle = (particle) => {
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255,255,255,${particle.opacity})`;
      context.shadowBlur = 10;
      context.shadowColor = "rgba(56,189,248,0.45)";
      context.fill();
    };

    const drawConnections = () => {
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distance = Math.hypot(dx, dy);
          if (distance <= connectionDistance) {
            const alpha = (1 - distance / connectionDistance) * 0.24;
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.lineWidth = 1;
            context.strokeStyle = `rgba(125,211,252,${alpha})`;
            context.shadowBlur = 6;
            context.shadowColor = "rgba(147,51,234,0.35)";
            context.stroke();
          }
        }
      }
    };

    const tick = () => {
      if (!running) {
        return;
      }

      context.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const particle = particles[i];
        particle.x += particle.velocityX;
        particle.y += particle.velocityY;

        if (particle.x <= 0 || particle.x >= width) {
          particle.velocityX *= -1;
        }
        if (particle.y <= 0 || particle.y >= height) {
          particle.velocityY *= -1;
        }

        drawParticle(particle);
      }

      drawConnections();
      animationFrame = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        running = false;
        window.cancelAnimationFrame(animationFrame);
      } else {
        running = true;
        animationFrame = window.requestAnimationFrame(tick);
      }
    };

    resize();
    animationFrame = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      running = false;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return <canvas ref={canvasRef} className={`pointer-events-none fixed inset-0 ${className}`} aria-hidden="true" />;
}

export default AnimatedBackground;
