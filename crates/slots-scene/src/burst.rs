use crate::sample;
use std::f64::consts::{PI, TAU};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{CanvasRenderingContext2d, HtmlCanvasElement};

const CELL: f64 = 4.0;
const DURATION: f64 = 2.8;
const FLASH_END: f64 = 0.45;
const GRAVITY: f64 = 0.9;
const DRAG: f64 = 2.6;
const SPARK_COLORS: [&str; 6] = [
    "#f7efff", "#bdffdf", "#a7f8d7", "#4edbc6", "#b896ff", "#9eafff",
];
const BAYER: [[f64; 4]; 4] = [
    [0.0, 8.0, 2.0, 10.0],
    [12.0, 4.0, 14.0, 6.0],
    [3.0, 11.0, 1.0, 9.0],
    [15.0, 7.0, 13.0, 5.0],
];
const TWINKLE_ARMS: [f64; 6] = [0.0, 1.0, 2.0, 3.0, 2.0, 1.0];

struct Spark {
    dx: f64,
    dy: f64,
    speed: f64,
    size: f64,
    life: f64,
    flicker: u32,
    color: &'static str,
}

struct Twinkle {
    x: f64,
    y: f64,
    delay: f64,
    color: &'static str,
}

struct Ring {
    delay: f64,
    span: f64,
    reach: f64,
    color: &'static str,
}

const RINGS: [Ring; 2] = [
    Ring {
        delay: 0.0,
        span: 0.55,
        reach: 1.5,
        color: "#bdffdf",
    },
    Ring {
        delay: 0.14,
        span: 0.6,
        reach: 1.15,
        color: "#b896ff",
    },
];

fn quantize(alpha: f64) -> f64 {
    (alpha.clamp(0.0, 1.0) * 4.0).ceil() / 4.0
}

fn build_sparks(seed: &mut u32) -> Vec<Spark> {
    (0..120)
        .map(|_| {
            let angle = -PI / 2.0 + (sample(seed) - 0.5) * TAU * 0.92;
            let color = (sample(seed) * SPARK_COLORS.len() as f64) as usize;
            Spark {
                dx: angle.cos(),
                dy: angle.sin(),
                speed: 0.55 + sample(seed).powf(0.7) * 1.6,
                size: if sample(seed) < 0.22 { 2.0 } else { 1.0 },
                life: 1.3 + sample(seed) * 1.3,
                flicker: (sample(seed) * 4.0) as u32,
                color: SPARK_COLORS[color],
            }
        })
        .collect()
}

fn build_twinkles(seed: &mut u32) -> Vec<Twinkle> {
    (0..16)
        .map(|_| {
            let color = (sample(seed) * SPARK_COLORS.len() as f64) as usize;
            Twinkle {
                x: 0.04 + sample(seed) * 0.92,
                y: 0.1 + sample(seed) * 0.8,
                delay: 0.25 + sample(seed) * 1.6,
                color: SPARK_COLORS[color],
            }
        })
        .collect()
}

#[wasm_bindgen]
pub struct TimerBurst {
    canvas: HtmlCanvasElement,
    context: CanvasRenderingContext2d,
    sparks: Vec<Spark>,
    twinkles: Vec<Twinkle>,
    origin_x: f64,
    origin_y: f64,
}

#[wasm_bindgen]
impl TimerBurst {
    #[wasm_bindgen(constructor)]
    pub fn new(canvas: HtmlCanvasElement, seed: u32) -> Result<TimerBurst, JsValue> {
        let context = canvas
            .get_context("2d")?
            .ok_or_else(|| JsValue::from_str("Canvas 2D unavailable"))?
            .dyn_into::<CanvasRenderingContext2d>()?;
        let mut seed = seed | 1;

        Ok(Self {
            canvas,
            context,
            sparks: build_sparks(&mut seed),
            twinkles: build_twinkles(&mut seed),
            origin_x: 0.0,
            origin_y: 0.0,
        })
    }

    pub fn resize(&mut self, css_width: f64, css_height: f64, origin_x: f64, origin_y: f64) {
        self.canvas
            .set_width((css_width / CELL).ceil().max(1.0) as u32);
        self.canvas
            .set_height((css_height / CELL).ceil().max(1.0) as u32);
        self.origin_x = (origin_x / CELL).floor();
        self.origin_y = (origin_y / CELL).floor();
    }

    pub fn draw(&self, seconds: f64) -> bool {
        let width = f64::from(self.canvas.width());
        let height = f64::from(self.canvas.height());
        let frame = (seconds * 18.0) as u32;
        self.context.clear_rect(0.0, 0.0, width, height);

        self.draw_flash(width, height, seconds);
        for ring in &RINGS {
            self.draw_ring(ring, height, seconds);
        }
        self.draw_twinkles(width, height, seconds, frame);
        self.draw_sparks(width, height, seconds, frame);
        self.context.set_global_alpha(1.0);

        seconds < DURATION
    }
}

impl TimerBurst {
    fn draw_flash(&self, width: f64, height: f64, seconds: f64) {
        if seconds >= FLASH_END {
            return;
        }
        let progress = seconds / FLASH_END;
        let radius = (0.15 + progress) * height * 1.4;
        let strength = (1.0 - progress).powi(2);
        let context = &self.context;
        context.set_fill_style_str("#a7f8d7");
        context.set_global_alpha(0.5);

        let left = (self.origin_x - radius).max(0.0) as u32;
        let right = (self.origin_x + radius).min(width) as u32;
        let top = (self.origin_y - radius).max(0.0) as u32;
        let bottom = (self.origin_y + radius).min(height) as u32;
        for y in top..bottom {
            for x in left..right {
                let distance = (f64::from(x) - self.origin_x).hypot(f64::from(y) - self.origin_y);
                let intensity = strength * (1.0 - distance / radius);
                let threshold = (BAYER[(y % 4) as usize][(x % 4) as usize] + 0.5) / 16.0;
                if intensity > threshold {
                    context.fill_rect(f64::from(x), f64::from(y), 1.0, 1.0);
                }
            }
        }
    }

    fn draw_ring(&self, ring: &Ring, height: f64, seconds: f64) {
        let progress = (seconds - ring.delay) / ring.span;
        if !(0.0..1.0).contains(&progress) {
            return;
        }
        let eased = 1.0 - (1.0 - progress).powi(3);
        let radius = 2.0 + eased * height * ring.reach;
        let steps = (radius * TAU).ceil() as u32;
        let context = &self.context;
        context.set_fill_style_str(ring.color);
        context.set_global_alpha(quantize(1.0 - progress));

        for step in 0..steps {
            let angle = f64::from(step) / f64::from(steps) * TAU;
            context.fill_rect(
                (self.origin_x + angle.cos() * radius).round(),
                (self.origin_y + angle.sin() * radius * 0.82).round(),
                1.0,
                1.0,
            );
        }
    }

    fn draw_sparks(&self, width: f64, height: f64, seconds: f64, frame: u32) {
        let context = &self.context;
        let spread = (width * 0.5).clamp(height, height * 3.0);
        for spark in &self.sparks {
            if seconds >= spark.life {
                continue;
            }
            let progress = seconds / spark.life;
            if progress > 0.65 && (frame + spark.flicker).is_multiple_of(3) {
                continue;
            }
            let fade = quantize(1.0 - ((progress - 0.65) / 0.35).max(0.0));
            context.set_fill_style_str(spark.color);

            for (lag, alpha) in [(0.06, 0.25), (0.03, 0.5), (0.0, 1.0)] {
                let time = (seconds - lag).max(0.0);
                let travel = spark.speed * (1.0 - (-DRAG * time).exp()) / DRAG;
                let fall = 0.5 * GRAVITY * height * time * time;
                let x = (self.origin_x + spark.dx * travel * spread).floor();
                let y = (self.origin_y + spark.dy * travel * height * 0.82 + fall).floor();
                let size = if lag > 0.0 { 1.0 } else { spark.size };
                context.set_global_alpha(fade * alpha);
                context.fill_rect(x, y, size, size);
            }
        }
    }

    fn draw_twinkles(&self, width: f64, height: f64, seconds: f64, frame: u32) {
        let context = &self.context;
        for twinkle in &self.twinkles {
            let local = seconds - twinkle.delay;
            if !(0.0..0.7).contains(&local) {
                continue;
            }
            let stage = ((local / 0.7) * TWINKLE_ARMS.len() as f64) as usize;
            let arm = TWINKLE_ARMS[stage.min(TWINKLE_ARMS.len() - 1)];
            let x = (twinkle.x * width).floor();
            let y = (twinkle.y * height).floor();

            context.set_fill_style_str(twinkle.color);
            context.set_global_alpha(if frame.is_multiple_of(2) { 0.75 } else { 0.6 });
            context.fill_rect(x - arm, y, arm * 2.0 + 1.0, 1.0);
            context.fill_rect(x, y - arm, 1.0, arm * 2.0 + 1.0);
            context.set_fill_style_str("#ffffff");
            context.set_global_alpha(1.0);
            context.fill_rect(x, y, 1.0, 1.0);
        }
    }
}
