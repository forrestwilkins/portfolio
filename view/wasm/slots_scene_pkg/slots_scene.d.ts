/* tslint:disable */
/* eslint-disable */

export class SlotsScene {
    free(): void;
    [Symbol.dispose](): void;
    draw(seconds: number): void;
    constructor(canvas: HTMLCanvasElement);
    resize(css_width: number, css_height: number): void;
}

export class TimerBurst {
    free(): void;
    [Symbol.dispose](): void;
    draw(seconds: number): boolean;
    constructor(canvas: HTMLCanvasElement, seed: number);
    resize(css_width: number, css_height: number, origin_x: number, origin_y: number): void;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_slotsscene_free: (a: number, b: number) => void;
    readonly __wbg_timerburst_free: (a: number, b: number) => void;
    readonly slotsscene_draw: (a: number, b: number) => [number, number];
    readonly slotsscene_new: (a: any) => [number, number, number];
    readonly slotsscene_resize: (a: number, b: number, c: number) => void;
    readonly timerburst_draw: (a: number, b: number) => number;
    readonly timerburst_new: (a: any, b: number) => [number, number, number];
    readonly timerburst_resize: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
