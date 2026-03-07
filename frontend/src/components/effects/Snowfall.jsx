import { useEffect, useRef } from "react";

function Snowfall({ className = "", flakeCount = 120 }) {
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
    let animationFrameId = 0;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const random = (min, max) => Math.random() * (max - min) + min;

    const flakes = Array.from({ length: flakeCount }, () => ({
      x: 0,
      y: 0,
      radius: 0,
      speed: 0,
      drift: 0,
      opacity: 0,
    }));

    const resetFlake = (flake, toTop = false) => {
      flake.x = random(0, width);
      flake.y = toTop ? random(-height, 0) : random(0, height);
      flake.radius = random(0.8, 3.2);
      flake.speed = random(0.35, 1.35);
      flake.drift = random(-0.35, 0.35);
      flake.opacity = random(0.2, 0.8);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      flakes.forEach((flake, index) => resetFlake(flake, index % 2 === 0));
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.y += flake.speed;
        flake.x += flake.drift + Math.sin((flake.y + i * 13) * 0.004) * 0.12;

        if (flake.y - flake.radius > height) {
          resetFlake(flake, true);
          flake.y = -flake.radius;
        }

        if (flake.x < -8) {
          flake.x = width + 8;
        } else if (flake.x > width + 8) {
          flake.x = -8;
        }

        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        context.shadowBlur = 8;
        context.shadowColor = "rgba(255, 255, 255, 0.55)";
        context.fill();
      }

      animationFrameId = window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [flakeCount]);

  return <canvas ref={canvasRef} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true" />;
}

export default Snowfall;
