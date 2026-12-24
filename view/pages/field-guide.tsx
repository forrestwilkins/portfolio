import { useEffect, useRef } from 'react';
import init, { mount } from '../wasm/field_guide_pkg/field_guide';

export function Component() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current!;
    let disposed = false;
    let guide: ReturnType<typeof mount> | undefined;
    const title = document.title;
    document.title = 'Rust in the Age of AI · Forrest Wilkins';
    init()
      .then(() => {
        if (!disposed) guide = mount(element);
      })
      .catch(() => {
        if (!disposed)
          element.textContent =
            'Unable to open the WebAssembly guide. Check your connection and reload.';
      });
    return () => {
      disposed = true;
      guide?.free();
      document.title = title;
    };
  }, []);
  return (
    <div id="manual" ref={root} role="main">
      Opening the Rust field guide…
    </div>
  );
}
