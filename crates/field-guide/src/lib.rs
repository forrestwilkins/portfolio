mod review;
mod scheduler;
use std::{cell::RefCell, rc::Rc};
use wasm_bindgen::{closure::Closure, prelude::*};
use web_sys::{window, Event, HtmlElement, KeyboardEvent};
mod art;
mod evidence;
mod labs;
mod lessons;
mod memory;
use lessons::BOOK;
fn esc(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}
fn buttons(names: &[&str]) -> String {
    format!(
        "<div class='keys'>{}</div>",
        names
            .iter()
            .map(|n| format!("<button>{n}</button>"))
            .collect::<String>()
    )
}
fn link(i: usize, name: &str) -> String {
    format!("<a href='#{}'>{name}</a>", BOOK[i].0)
}
fn stored(key: &str) -> Option<String> {
    window()?.local_storage().ok()??.get_item(key).ok()?
}
fn save(key: &str, value: &str) {
    if let Ok(Some(s)) = window().unwrap().local_storage() {
        let _ = s.set_item(key, value);
    }
}
#[derive(Default)]
struct State {
    page: usize,
    done: u32,
    paused: bool,
    step: usize,
    answer: String,
    mem: memory::Memory,
    lab: labs::Lab,
}
impl State {
    fn reset(&mut self) {
        self.mem = Default::default();
        self.lab = Default::default();
        self.step = 0;
        self.answer.clear()
    }
    fn navigate(&mut self) {
        let hash = window().unwrap().location().hash().unwrap_or_default();
        self.page = BOOK
            .iter()
            .position(|b| b.0 == hash.trim_start_matches('#'))
            .unwrap_or(0);
        if self.page > 0 {
            save("rust.last", BOOK[self.page].0)
        }
        self.reset();
        if self.page == 3 {
            self.mem.act("Create String");
            self.step = 1
        }
    }
    fn action(&mut self, a: &str) {
        if self.page == 3 {
            if let Some(index) = memory::STEPS
                .iter()
                .enumerate()
                .position(|(i, _)| format!("{:02}", i + 1) == a)
            {
                self.mem = Default::default();
                self.step = index + 1;
                for step in &memory::STEPS[..self.step] {
                    self.mem.act(step)
                }
                return;
            }
        }
        match a {
            "Pause motion" | "Play motion" => {
                self.paused = !self.paused;
                save("rust.pause", if self.paused { "1" } else { "0" })
            }
            "Stamp chapter" | "✓ Completed" => {
                self.done ^= 1 << self.page;
                save("rust.done", &self.done.to_string())
            }
            "Reset" => self.reset(),
            "Step" if self.page == 3 => {
                if self.step >= memory::STEPS.len() || self.step == 0 {
                    self.reset()
                }
                self.mem.act(memory::STEPS[self.step]);
                self.step += 1
            }
            _ if a.starts_with("A · ") || a.starts_with("B · ") => self.answer = a.into(),
            _ if self.page == 3 => {
                if !matches!(a, "Rotate left" | "Rotate right" | "Zoom in" | "Zoom out") {
                    self.step = 0
                }
                self.mem.act(a)
            }
            _ => self.lab.act(self.page, a),
        }
    }
    fn html(&self) -> String {
        let n = self.page;
        let count = BOOK.len() - 1;
        let completed = |i: usize| self.done & (1 << i) != 0;
        let progress = self.done.count_ones();
        let pause = if self.paused {
            "Play motion"
        } else {
            "Pause motion"
        };
        let toc = BOOK
            .iter()
            .enumerate()
            .map(|(i, b)| {
                link(
                    i,
                    &format!("{i:02}　{} {}", b.1, if completed(i) { "✓" } else { "" }),
                )
            })
            .collect::<String>();
        let body = if n == 0 {
            let resume = stored("rust.last")
                .and_then(|s| BOOK.iter().position(|b| b.0 == s))
                .unwrap_or(1);
            format!("<article class='cover'><div><small>FIELD GUIDE　/　VOL. 01</small><h1>Rust in the<br>Age of <em>AI</em></h1><p>A field guide to becoming a Rust engineer when machines can write the code.</p><div class='start'>{}{}</div></div>{}</article><section id='index'><h2>Table of contents</h2><nav>{toc}</nav></section>",link(resume,if resume==1{"Start reading →"}else{"Resume reading →"}),link(3,"Try the memory lab ↗"),art::cover())
        } else {
            let (_, title, lesson, question, choices, why, url) = BOOK[n];
            let (demo, source) = if n == 3 {
                (
                    format!(
                        "{}<small>{}</small>{}",
                        format_args!("{}<div class='timeline' aria-label='Trace positions'>{}</div>",buttons(&["Step"]),memory::STEPS.iter().enumerate().map(|(i,action)|format!("<button title='{action}' aria-label='Step {:02} · {action}' aria-pressed='{}'>{:02}</button>",i+1,self.step==i+1,i+1)).collect::<String>()),
                        if self.step == 0 {
                            "Free play · Step starts a new trace".into()
                        } else {
                            format!("Trace {:02} / 10", self.step)
                        },
                        self.mem.render()
                    ),
                    include_str!("memory.rs"),
                )
            } else {
                self.lab.render(n)
            };
            let answers = choices
                .split('|')
                .enumerate()
                .map(|(i, c)| {
                    format!(
                        "<button>{} · {}</button>",
                        if i == 0 { "A" } else { "B" },
                        c.trim_start_matches('*')
                    )
                })
                .collect::<String>();
            let correct = self
                .answer
                .starts_with(if choices.starts_with('*') { "A" } else { "B" });
            let feedback = if self.answer.is_empty() {
                String::new()
            } else {
                format!("{} {why}", if correct { "Correct." } else { "Try again." })
            };
            let extra = match n {
                1 => (0..3).map(evidence::chart).collect(),
                5 => evidence::chart(3),
                13 => evidence::references(),
                _ => String::new(),
            };
            let reaction = if !self.answer.is_empty() && correct {
                "cheer"
            } else if !self.mem.error.is_empty() {
                "warn"
            } else {
                ""
            };
            let next = if n < count {
                link(n + 1, "Next →")
            } else {
                link(0, "Cover ↑")
            };
            format!("<div class='spread'><article><small>CHAPTER {n:02}　/　{count:02}</small><h1>{title}</h1><button class='jump'>Jump to lab ↓</button>{lesson}<a href='{url}'>Further reading ↗</a>{extra}</article><aside tabindex='-1'><div class='lab'><div class='mascot {reaction}'>{}</div><small>FIG. {n:02}　/　INTERACTIVE</small>{demo}<div class='keys'>{}<button>{}</button></div><details><summary>How this works</summary><p>{}</p><pre>{}</pre></details></div><section><small>FIELD CHECK</small><h3>{question}</h3>{answers}<p role='status'>{feedback}</p></section></aside></div><footer>{}<span>{n:02} / {count:02}</span>{next}</footer>",art::crab(!self.mem.error.is_empty(),n),if n==13{""}else{"<button>Reset</button>"},if completed(n){"✓ Completed"}else{"Stamp chapter"},labs::method(n),esc(source),link(n-1,"← Previous"))
        };
        format!("<style>{}</style><div class='book {}'><header><a href='/'>← Portfolio</a><details><summary>Contents</summary><nav>{toc}</nav></details><span>{progress}/{count} stamped</span><button>{pause}</button></header>{body}</div>",include_str!("style.css"),if self.paused{"still"}else{""})
    }
}
type Listener = (&'static str, Closure<dyn FnMut(Event)>);
#[wasm_bindgen]
pub struct Guide {
    events: Vec<Listener>,
}
impl Drop for Guide {
    fn drop(&mut self) {
        for (name, f) in &self.events {
            let _ = window()
                .unwrap()
                .remove_event_listener_with_callback(name, f.as_ref().unchecked_ref());
        }
    }
}
#[wasm_bindgen]
pub fn mount(root: HtmlElement) -> Result<Guide, JsValue> {
    let win = window().unwrap();
    let mut state = State {
        done: stored("rust.done")
            .and_then(|s| s.parse().ok())
            .unwrap_or(0),
        paused: stored("rust.pause").as_deref() == Some("1"),
        ..Default::default()
    };
    state.navigate();
    root.set_inner_html(&state.html());
    let shared = Rc::new(RefCell::new(state));
    let mut guide = Guide { events: vec![] };
    for name in ["click", "hashchange", "keydown"] {
        let root = root.clone();
        let shared = shared.clone();
        let f = Closure::wrap(Box::new(move |event: Event| {
            let win = window().unwrap();
            let mut state = shared.borrow_mut();
            let mut focus = None;
            if name == "keydown" {
                let k = event.unchecked_into::<KeyboardEvent>();
                if k.alt_key() || k.ctrl_key() || k.meta_key() {
                    return;
                }
                let i = state.page;
                let target = match k.key().as_str() {
                    "ArrowLeft" if i > 0 => i - 1,
                    "ArrowRight" if i + 1 < BOOK.len() => i + 1,
                    _ => return,
                };
                let _ = win.location().set_hash(BOOK[target].0);
                return;
            } else if name == "click" {
                let Some(t) = event
                    .target()
                    .and_then(|t| t.dyn_into::<HtmlElement>().ok())
                else {
                    return;
                };
                if !root.contains(Some(&t)) {
                    return;
                }
                if t.tag_name() == "A" {
                    if let Ok(Some(d)) = root.query_selector("header details") {
                        let _ = d.remove_attribute("open");
                    }
                    return;
                }
                if t.tag_name() != "BUTTON" {
                    return;
                }
                let a = t.inner_text();
                if a == "Jump to lab ↓" {
                    if let Ok(Some(el)) = root.query_selector("aside") {
                        el.scroll_into_view();
                        let _ = el.unchecked_into::<HtmlElement>().focus();
                    }
                    return;
                }
                if a == "Copy prompt" {
                    if let Ok(Some(p)) = root.query_selector("#prompt") {
                        if !win.is_secure_context() {
                            t.set_inner_text("Select the prompt to copy");
                            return;
                        }
                        let _promise = win
                            .navigator()
                            .clipboard()
                            .write_text(&p.text_content().unwrap_or_default());
                    }
                    return;
                }
                let nodes = root.query_selector_all("button").unwrap();
                focus = (0..nodes.length())
                    .find(|i| nodes.item(*i).is_some_and(|b| b.is_same_node(Some(&t))));
                state.action(&a);
            } else {
                state.navigate()
            }
            let scroll = win.scroll_y().unwrap_or_default();
            root.set_inner_html(&state.html());
            if let Some(i) = focus {
                if let Some(el) = root.query_selector_all("button").unwrap().item(i) {
                    let _ = el.unchecked_into::<HtmlElement>().focus();
                }
                win.scroll_to_with_x_and_y(0., scroll);
            } else {
                win.scroll_to_with_x_and_y(0., 0.);
            }
        }) as Box<dyn FnMut(Event)>);
        win.add_event_listener_with_callback(name, f.as_ref().unchecked_ref())?;
        guide.events.push((name, f));
    }
    Ok(guide)
}
