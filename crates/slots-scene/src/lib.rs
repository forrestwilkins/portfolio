mod burst;

pub use burst::TimerBurst;
use nebula::Nebula;
use std::f64::consts::TAU;
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{window, CanvasRenderingContext2d, HtmlCanvasElement};

const NEBULA_PALETTE: [(u8, u8, u8); 5] = [
    (23, 26, 66),
    (49, 51, 108),
    (134, 81, 204),
    (56, 170, 166),
    (174, 241, 219),
];

const STELLAR_COLORS: [&str; 4] = ["#9eafff", "#cba4fc", "#77d6db", "#bdffdf"];

struct Star {
    x: f64,
    y: f64,
    phase: f64,
    period: f64,
    brightness: f64,
    arm: f64,
    color: &'static str,
}

pub(crate) fn sample(seed: &mut u32) -> f64 {
    *seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
    (*seed >> 8) as f64 / 16_777_216.0
}

fn build_stars() -> Vec<Star> {
    let mut seed = 0x1a9e_f472;
    (0..256)
        .map(|index| {
            let size = sample(&mut seed);
            let color = (sample(&mut seed) * STELLAR_COLORS.len() as f64) as usize;
            Star {
                x: 0.025 + sample(&mut seed) * 0.95,
                y: 0.025 + sample(&mut seed) * 0.95,
                phase: sample(&mut seed) * TAU,
                period: 6.0 + sample(&mut seed) * 11.0,
                brightness: 0.25 + size * 0.5,
                arm: if index % 11 == 0 {
                    2.0 + (size * 2.0).round()
                } else {
                    0.0
                },
                color: STELLAR_COLORS[color],
            }
        })
        .collect()
}

#[wasm_bindgen]
pub struct SlotsScene {
    canvas: HtmlCanvasElement,
    context: CanvasRenderingContext2d,
    nebula: Nebula,
    stars: Vec<Star>,
}

#[wasm_bindgen]
impl SlotsScene {
    #[wasm_bindgen(constructor)]
    pub fn new(canvas: HtmlCanvasElement) -> Result<SlotsScene, JsValue> {
        let context = canvas
            .get_context("2d")?
            .ok_or_else(|| JsValue::from_str("Canvas 2D unavailable"))?
            .dyn_into::<CanvasRenderingContext2d>()?;
        let document = window()
            .and_then(|window| window.document())
            .ok_or_else(|| JsValue::from_str("Document unavailable"))?;

        Ok(Self {
            canvas,
            context,
            nebula: Nebula::with_palette(&document, NEBULA_PALETTE, 0.49, 0.418)?,
            stars: build_stars(),
        })
    }

    pub fn resize(&mut self, css_width: f64, css_height: f64) {
        let scale = (1200.0 / css_width.max(css_height).max(1.0)).min(1.0);
        let width = css_width * scale;
        let height = css_height * scale;
        self.canvas.set_width((width / 2.0).ceil().max(1.0) as u32);
        self.canvas
            .set_height((height / 2.0).ceil().max(1.0) as u32);
        self.nebula.resize(width, height);
    }

    pub fn draw(&mut self, seconds: f64) -> Result<(), JsValue> {
        let context = &self.context;
        let width = f64::from(self.canvas.width());
        let height = f64::from(self.canvas.height());
        let time = seconds * 1000.0;
        if self.nebula.needs_update(time) {
            self.nebula.update(time, seconds)?;
        }

        context.set_fill_style_str("#0b091e");
        context.fill_rect(0.0, 0.0, width, height);
        context.set_global_alpha(0.91 + 0.09 * (seconds * 0.34).cos());
        self.nebula.draw(context, width, height);
        self.draw_stars(width, height, seconds);
        context.set_global_alpha(1.0);

        Ok(())
    }
}

impl SlotsScene {
    fn draw_stars(&self, width: f64, height: f64, seconds: f64) {
        let context = &self.context;
        let count = ((width * height / 400.0) as usize).clamp(64, self.stars.len());
        for star in &self.stars[..count] {
            let phase = seconds * TAU / star.period + star.phase;
            let wave = 0.5 + 0.5 * phase.sin();
            let x = (star.x * width).floor();
            let y = (star.y * height).floor();
            context.set_fill_style_str(star.color);

            if star.arm > 0.0 {
                let intensity = 0.2 + 0.8 * wave.powi(3);
                let arm = star.arm;
                context.set_global_alpha(intensity * 0.14);
                context.fill_rect(x - 1.0, y - 1.0, 3.0, 3.0);
                context.fill_rect(x - arm, y, arm * 2.0 + 1.0, 1.0);
                context.fill_rect(x, y - arm - 1.0, 1.0, arm * 2.0 + 3.0);
                context.set_global_alpha(intensity * 0.48);
                context.fill_rect(x - 1.0, y, 3.0, 1.0);
                context.fill_rect(x, y - 1.0, 1.0, 3.0);
                context.set_global_alpha(0.34 + 0.66 * intensity);
            } else {
                context.set_global_alpha(star.brightness * (0.34 + 0.66 * wave));
            }

            context.fill_rect(x, y, 1.0, 1.0);
        }
    }
}
