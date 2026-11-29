import { useEffect, useRef } from 'react';

const frameInterval = 1000 / 30;

const SlotsBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const mount = async () => {
      const wasm = await import('../../wasm/slots_scene_pkg/slots_scene.js');
      if (disposed) {
        return;
      }

      await wasm.default();
      if (disposed) {
        return;
      }

      const scene = new wasm.SlotsScene(canvas);
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );
      let frame = 0;
      let lastFrame: number | undefined;
      let seconds = 4;

      const pause = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        lastFrame = undefined;
      };

      const paint = () => {
        try {
          scene.draw(reducedMotion.matches ? 4 : seconds);
          return true;
        } catch {
          cleanup?.();
          canvas.width = 1;
          return false;
        }
      };

      const animate = (now: number) => {
        if (lastFrame === undefined) {
          lastFrame = now;
        }
        const elapsed = now - lastFrame;
        if (elapsed >= frameInterval) {
          seconds += elapsed / 1000;
          lastFrame = now;
          if (!paint()) {
            return;
          }
        }
        frame = requestAnimationFrame(animate);
      };

      const update = () => {
        pause();
        if (document.hidden || !paint()) {
          return;
        }
        if (!reducedMotion.matches) {
          frame = requestAnimationFrame(animate);
        }
      };

      const resize = () => {
        const { width, height } = canvas.getBoundingClientRect();
        scene.resize(width, height);
        update();
      };

      const observer = new ResizeObserver(resize);
      cleanup = () => {
        pause();
        observer.disconnect();
        document.removeEventListener('visibilitychange', update);
        reducedMotion.removeEventListener('change', update);
        scene.free();
        cleanup = undefined;
      };

      document.addEventListener('visibilitychange', update);
      reducedMotion.addEventListener('change', update);
      observer.observe(canvas);
    };

    void mount().catch(() => cleanup?.());
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="slots-backdrop" />
  );
};

export default SlotsBackground;
