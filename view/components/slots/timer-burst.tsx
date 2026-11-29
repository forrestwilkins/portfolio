import { useEffect, useRef, type RefObject } from 'react';

interface Props {
  originRef: RefObject<HTMLElement | null>;
  onDone: () => void;
}

const TimerBurst = ({ originRef, onDone }: Props) => {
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

      const burst = new wasm.TimerBurst(canvas, Date.now() >>> 0);
      let frame = 0;
      let start: number | undefined;

      const resize = () => {
        const bounds = canvas.getBoundingClientRect();
        const origin = originRef.current?.getBoundingClientRect() ?? bounds;
        burst.resize(
          bounds.width,
          bounds.height,
          origin.left + origin.width / 2 - bounds.left,
          origin.top + origin.height / 2 - bounds.top,
        );
      };

      const animate = (now: number) => {
        start ??= now;
        if (!burst.draw((now - start) / 1000)) {
          cleanup?.();
          onDone();
          return;
        }
        frame = requestAnimationFrame(animate);
      };

      const observer = new ResizeObserver(resize);
      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        burst.free();
        cleanup = undefined;
      };

      resize();
      observer.observe(canvas);
      frame = requestAnimationFrame(animate);
    };

    void mount().catch(() => {
      cleanup?.();
      onDone();
    });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [originRef, onDone]);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="slots-timer-burst" />
  );
};

export default TimerBurst;
