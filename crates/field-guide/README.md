# Rust in the Age of AI

Build plan and maintenance record, 2026-12-20

1. Compare primary sources in evidence.rs. Keep observations separate from the simulated labs.
2. Mount a route-local Rust application. Use ink on warm paper, orange ownership, blue loans, green validation and deep red errors. Keep the lab beside the teaching text.
3. Validate the borrow trace, perspective projection and keyboard flow first.
4. Add the chapter sequence from delegation through production evidence, review practice, systems thinking and independent projects.
5. Exercise the release package in Chromium and verify the repository checks.

The existing wasm-pack web target integrates with Vite. Trunk would duplicate bundling. Direct wasm-bindgen and web-sys bindings keep one event owner without a second component runtime (Yew, Leptos or Dioxus) or gloo wrappers. js-sys comes through web-sys. A few convex boxes need only projected SVG polygons. This avoids a WebGL context (three-d), GPU adapters (wgpu), a game loop (Bevy or macroquad), extra vector math (glam) and tessellation (lyon). HTML tables serve as the charts so Plotters would duplicate labels.

## Compatibility snapshot

The [docs.rs](https://docs.rs/) package listings reviewed on 2026-12-20 showed Leptos 0.8.23, Dioxus 0.7.10, Yew 0.23.0, gloo 0.13.0, wgpu 31.0.1, Bevy 0.20.1, three-d 0.19.0, macroquad 0.4.16, glam 0.34.3, lyon 1.0.19, Plotters 0.3.7, wasm-bindgen 0.2.130, web-sys and js-sys 0.3.107, wasm-pack 0.15.2 and Trunk 0.22.2. This is a design comparison. Only the selected stack was built. The lockfile pairs wasm-bindgen 0.2.128 with web-sys and js-sys 0.3.105, compatible with the installed wasm-pack 0.14.0. Keep the CLI and bindings compatible when updating.

## Extend the booklet

Run Cargo commands here. Use cargo test for the modeled transitions, data checks and rustc listing tests. Run cargo fmt --check and cargo clippy. At the repository root run npm run wasm:build after editing the crate or the route adapter, which is embedded by the architecture inspector. The build script also writes the WASM fingerprints. Use scripts/check-artifacts.sh check wasm to verify. Follow DEPLOY.md for a separate production refresh. The service worker includes JS and WASM in its installation cache, so route-level lazy initialization still has a download cost on installation.

Append a stable chapter slug and lesson to BOOK in src/lessons.rs. Keep existing positions stable because stamp bits and lab dispatch use the chapter index. The two answers use a pipe separator and a leading asterisk marks the correct choice. Use trusted static HTML only. Escape code before interpolation. Update MODES, act and render in src/labs.rs together. Add a model test and extend e2e/specs/field-guide.spec.ts when adding a spread. Source disclosures use include_str! so the release viewer stays tied to its implementation.

For evidence changes read the primary report and record publication date, scope, units, conditions, caveats and exact values. All studies here are author reports. Preserve empty series when no comparable numbers are available. Verify indexed conversions and adjust the chapter selectors if order changes. Recheck dates and links before a release.

## Verification and scope

The guide has thirteen spreads plus the cover. Labs use deterministic click steps, with perspective SVG for the two memory labs. The full examples are checked separately from context-dependent fragments. No user code is executed. Motion is finite and CSS-driven. No sound is requested from the browser. Check mobile Safari and real assistive technology separately. Future work could add more sprite actions, per-operation motion paths, richer scheduler interleavings and more independently replicated production measurements.
