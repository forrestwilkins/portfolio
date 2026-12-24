use super::*;
const MODES: &[&[&str]] = &[
    &[],
    &["Traditional", "Assisted", "Agent-led"],
    &["Manual", "Tracing GC", "Ownership"],
    &[],
    &["Flags", "Enum"],
    &[
        "Use after free",
        "Double free",
        "Bounds",
        "Uninitialized",
        "Overflow",
    ],
    &[],
    &[
        "Android",
        "Pingora",
        "Firecracker",
        "Discord",
        "Dropbox",
        "Mononoke",
    ],
    &["Tutor", "Pair", "Autonomous"],
    &[],
    &[],
    &["Contiguous", "Scattered"],
    &["Mount", "Events", "Geometry", "Chart", "Sprite"],
    &[],
];
const PHASES: &[&str] = &["Draft", "Open", "Ratified", "Rejected", "Cancelled"];
const GATES: &[&str] = &[
    "Specification",
    "Implementation",
    "Compilation",
    "Testing",
    "Review",
    "Correction",
    "Validation",
];
const MILES: &[&str] = &[
    "Solve Rustlings moves without hints",
    "Build a borrowed log parser",
    "Serve proposals with Tokio",
    "Reject cross-workspace writes in tests",
    "Render a WASM memory map",
    "Review an agent patch and rebuild it solo",
];
const SKILLS: &[&str] = &["Master", "Understand", "Recognize", "Look up", "Delegate"];
#[derive(Default)]
pub struct Lab {
    mode: usize,
    phase: usize,
    pick: usize,
    flags: usize,
    note: String,
    scheduler: scheduler::Scheduler,
    model: memory::Memory,
}
fn flow(items: &[&str], active: usize) -> String {
    let nodes = items
        .iter()
        .enumerate()
        .map(|(i, v)| {
            if active == i {
                format!("<strong>▶ {v}</strong>")
            } else {
                v.to_string()
            }
        })
        .collect::<Vec<_>>();
    format!("<div class='flow'>{}</div>", nodes.join(" → "))
}
fn milestones() -> usize {
    stored("rust.projects")
        .and_then(|s| s.parse().ok())
        .unwrap_or(0)
}
impl Lab {
    pub fn act(&mut self, n: usize, a: &str) {
        self.note.clear();
        if let Some(i) = MODES[n].iter().position(|v| *v == a) {
            self.mode = i;
            self.phase = 0;
            self.flags = 0;
            return;
        }
        match n {
            2 => match a {
                "Allocate" if self.phase == 0 => self.phase = 1,
                "Move" if self.phase == 1 => self.phase = 2,
                "Release" if matches!(self.phase, 1 | 2) => {
                    self.phase = match self.mode {
                        0 if self.phase == 2 => 3,
                        1 if self.phase == 2 => 4,
                        1 => 5,
                        _ => 0,
                    }
                }
                "Clear alias" if self.phase == 4 => self.phase = 5,
                "Clear alias" if self.phase == 3 => self.phase = 0,
                "Collect" if self.phase == 5 => self.phase = 0,
                "Rotate left" | "Rotate right" | "Zoom in" | "Zoom out" => self.model.act(a),
                _ => {
                    self.note =
                        "No change. Check the active handle, aliases and memory policy.".into()
                }
            },
            4 if self.mode == 0 => self.flags ^= if a == "Toggle ratified" { 1 } else { 2 },
            4 => {
                if let Some(p) = PHASES.iter().position(|v| *v == a) {
                    if matches!((self.phase, p), (0, 1 | 4) | (1, 2..=4)) {
                        self.phase = p
                    } else {
                        self.note = "Transition denied. Reset for a new draft.".into()
                    }
                }
            }
            5 => self.phase = (self.phase + 1) % 3,
            6 => self.scheduler.act(a),
            8 => {
                if let Some(i) = SKILLS.iter().position(|v| *v == a) {
                    self.phase = i
                }
            }
            9 => {
                if a == "Next patch" {
                    self.phase = (self.phase + 1) % review::PATCHES.len();
                    self.pick = 0
                } else {
                    self.pick = review::PATCHES[self.phase]
                        .2
                        .split('|')
                        .position(|v| v == a)
                        .unwrap_or(0)
                        + 1
                }
            }
            10 => {
                self.phase = if a == "Fail validation" {
                    4
                } else {
                    (self.phase + 1) % GATES.len()
                }
            }
            11 => match a {
                "Allocate" => self.phase = 1,
                "Read next" if self.phase > 0 => self.phase = self.phase % 8 + 1,
                "Free" => self.phase = 0,
                "Optimize CPU" => self.pick ^= 1,
                _ => self.note = "Allocate first.".into(),
            },
            13 => {
                if let Some(i) = MILES.iter().position(|v| *v == a.trim_start_matches("✓ ")) {
                    save("rust.projects", &(milestones() ^ (1 << i)).to_string())
                }
            }
            _ => (),
        }
    }
    pub fn render(&self, n: usize) -> (String, &'static str) {
        let (m, p) = (self.mode, self.phase);
        let mut html = buttons(MODES[n]);
        if let Some(name) = MODES[n].get(m) {
            html = html.replacen(
                &format!("<button>{name}"),
                &format!("<button aria-pressed='true'>{name}"),
                1,
            )
        }
        let mut body = match n {
            1 => {
                let roles = [
                    ["Human", "Human", "Human", "Human", "Human"],
                    ["Human", "Pair", "Pair", "Human", "Human"],
                    ["Human", "Agent", "Agent", "Human", "Human"],
                ][m];
                let lanes = ["Define", "Implement", "Test", "Review", "Release"]
                    .iter()
                    .zip(roles)
                    .map(|(task, actor)| format!("<div class='track'>{task} → {actor}</div>"))
                    .collect::<String>();
                format!("<h3>Who owns the next step?</h3>{lanes}<p>Illustrative roles only. {} The engineer remains accountable for the release.</p>",["Write and execute the retry test yourself.","Predict the race before requesting test suggestions.","Give the agent a local fixture and require the failing output before a patch."][m])
            }
            2 => {
                let mut model = self.model.clone();
                model.owner = match p {
                    1 => 1,
                    2 => 2,
                    4 => 1,
                    5 => 1,
                    _ => 0,
                };
                format!("{}{}{}<p>Virtual allocation · {}</p>",memory::scene(&model),buttons(&["Rotate left","Rotate right","Zoom in","Zoom out"]),buttons(&["Allocate","Move","Release","Clear alias","Collect"]),match p{0=>"Empty",1=>"a owns or points to the object",2 if m==2=>"b owns it. a is unavailable",2=>"b is active. a still aliases the bytes",3=>"Freed. a dangles. Never dereference it",4=>"a keeps the bytes reachable",_=>"Unreachable heap object pending collection. The diagram still shows its former handle"})
            }
            4 if m == 0 => format!(
                "{}<pre>ratified = {}\ncancelled = {}</pre><p>{}</p>",
                buttons(&["Toggle ratified", "Toggle cancelled"]),
                self.flags & 1 != 0,
                self.flags & 2 != 0,
                if self.flags == 3 {
                    "Contradiction accepted. Switch to Enum."
                } else {
                    "Two flags permit four combinations."
                }
            ),
            4 => format!(
                "{}<pre>Draft → Open → Ratified | Rejected\nDraft | Open → Cancelled</pre>{}",
                flow(&[PHASES[p]], 0),
                buttons(&PHASES[1..])
            ),
            5 => {
                let (code, attempt, result) = [
                    (
                        "let a = String::from(\"x\"); drop(a); println!(\"{a}\");",
                        "freed → read",
                        "E0382 · moved into drop. Compiler stops the read.",
                    ),
                    (
                        "let a = Box::new(1); drop(a); drop(a);",
                        "freed → free again",
                        "E0382 · second drop tries to reuse a moved owner.",
                    ),
                    (
                        "let i = std::env::args().count(); let _ = [0][i];",
                        "index outside length",
                        "Compiles. Out-of-range indexing panics at runtime. Use get.",
                    ),
                    (
                        "let n: u32; println!(\"{n}\");",
                        "empty slot → read",
                        "E0381 · possibly uninitialized binding. No execution.",
                    ),
                    (
                        "let n = u8::MAX; let next = n.checked_add(1);",
                        "255 + 1",
                        "Compiles. The checked operation returns None.",
                    ),
                ][m];
                format!("<pre>{}</pre>{}<p role='status'>{}</p>{}<small>Simulated compiler and runtime</small>",esc(code),flow(&["Source","Attempt","Verdict"],p),["Predict the outcome.",attempt,result][p],buttons(&["Step"]))
            }
            6 => self.scheduler.render(),
            7 => evidence::chart(3 + m),
            8 => {
                let prompt=["Tutor me on first(input: &str) returning the first nonempty borrowed line. Give one lifetime hint, ask me to predict the signature, then wait. No solution.","Review my first(&str) parser. Compare find with a loop. Explain who owns the returned bytes and suggest a failing whitespace case before editing.","Implement first(&str) -> Option<&str> without allocation. Preserve spaces, skip empty lines, test CRLF and empty input. Run cargo test and report the diff and remaining assumptions."][m];
                format!("<h3>Codex / Claude Code</h3><pre id='prompt'>{}</pre>{}<h3>Practice map</h3>{}<p>{}</p>",esc(prompt),buttons(&["Copy prompt"]),buttons(SKILLS),["Master ownership. Draw the returned slice inside the input buffer.","Understand how the iterator stops at its first match.","Recognize closures and elided lifetimes while reading a diff.","Look up the exact line terminators accepted by str::lines.","Delegate repetitive fixtures after writing a tricky case yourself."][p])
            }
            9 => review::render(p, self.pick),
            10 => format!(
                "{}<p>{}</p>{}",
                flow(GATES, p),
                [
                    "Define who may close an open proposal.",
                    "Write the failing policy test, then add the membership check.",
                    "Run cargo check. Fix type failures before proceeding.",
                    "Run the workspace suite and a real database race.",
                    "Inspect the gap between membership lookup and mutation.",
                    "Bring the permission check inside the atomic write.",
                    "Repeat the denied request and verify unchanged state. Re-run CI."
                ][p],
                if p == 6 {
                    buttons(&["Advance", "Fail validation"])
                } else {
                    buttons(&["Advance"])
                }
            ),
            11 => {
                let line = if m == 0 {
                    p.saturating_sub(1) / 4
                } else {
                    p.saturating_sub(1)
                };
                let cpu = if self.pick == 0 { 10 } else { 5 };
                format!("<h3>One-line cache</h3>{}<pre>{}</pre><p>{}</p><h3>Illustrative serial request · ms</h3>{}<p>Total {} ms</p>{}",buttons(&["Allocate","Read next","Free"]),if p==0{"No allocation".into()}else{format!("Read {p} / 8 → line {line} · {}\n{}",if m==0&&(p-1)%4!=0{"HIT"}else{"MISS"},(0..8).map(|i|format!("{}{} ",if i==p-1{"▶"}else{""},if m==0{i/4}else{i})).collect::<String>())},"Each toy cache line holds four values. Allocate reads the first. Scattered values occupy separate lines. Free ends this trace.",flow(&["DB 70","Wire 15",&format!("CPU {cpu}"),"Encode 5"],2),90+cpu,buttons(&["Optimize CPU"]))
            }
            12 => format!(
                "{}<p>{}</p><pre>{}</pre>",
                flow(&["Vite", "WASM", "State", "HTML / SVG"], [0, 2, 3, 3, 3][m]),
                [
                    "The route owns the exported handle.",
                    "Listeners share a single Rust state.",
                    "Perspective maps each corner to screen coordinates.",
                    "Table widths use a common maximum within a study.",
                    "Each nonblank cell becomes an SVG rectangle."
                ][m],
                esc([
                    include_str!("../../../view/pages/field-guide.tsx"),
                    include_str!("lib.rs"),
                    include_str!("memory.rs"),
                    include_str!("evidence.rs"),
                    include_str!("art.rs")
                ][m])
            ),
            13 => {
                let bits = milestones();
                MILES
                    .iter()
                    .enumerate()
                    .map(|(i, v)| {
                        format!(
                            "<div class='keys'><button>{}{v}</button></div>",
                            if bits & (1 << i) > 0 { "✓ " } else { "" }
                        )
                    })
                    .collect()
            }
            _ => String::new(),
        };
        if n == 5 {
            let cells = [
                ["a", "heap", "drop", "read"],
                ["a", "heap", "drop", "drop"],
                ["0", "1?", "—", "—"],
                ["n", "?", "read", "—"],
                ["255", "+1", "None", "—"],
            ][m];
            let mut strip = String::from("<div class='strip'>");
            for (i, v) in cells.iter().enumerate() {
                let style = if p == 2 && i == [3, 3, 1, 2, 2][m] {
                    if m == 4 {
                        "pass"
                    } else {
                        "bad"
                    }
                } else if p == 1 && i == [2, 2, 1, 1, 1][m] {
                    "active"
                } else {
                    ""
                };
                strip += &format!("<span class='{style}'>{v}</span>")
            }
            body = format!("{strip}</div>{body}");
        }
        if n == 11 && p > 0 {
            let mut strip = String::from("<div class='strip'>");
            for i in 0..8 {
                let style = if i + 1 == p {
                    "active"
                } else if m == 0 && i / 4 == (p - 1) / 4 {
                    "cold"
                } else {
                    ""
                };
                strip += &format!("<span class='{style}'>{i}</span>")
            }
            body=format!("{strip}</div>Orange marks the current element. Blue neighbors share its line.{body}");
        }
        let src = match n {
            6 => include_str!("scheduler.rs"),
            7 => include_str!("evidence.rs"),
            9 => include_str!("review.rs"),
            _ => include_str!("labs.rs"),
        };
        (
            format!("{html}{body}<p role='status'>{}</p>", self.note),
            src,
        )
    }
}
pub fn method(n: usize) -> &'static str {
    match n{
2|3=>"Rust projects cuboid corners with a perspective divide and sorts faces by depth. Flat shading approximates light. Positions are symbolic. Shared lines cap at five.",
6=>"Each click advances a deterministic lock or mailbox operation. Waiting tasks retry manually. Real Tokio wakeups are asynchronous.",
7=>"Each table scales bars from zero to the larger of 100 and the maximum shown. Values remain in the source units or explicitly labeled indices.",
11=>"Integer division groups four neighboring elements into one cache line. The request model adds serial stage times and ignores overlap.",
_=>"Rust maps button events to a chapter state, then emits a new HTML view. These finite examples run locally. Code excerpts and compiler outcomes are teaching material, with no live compiler."
}
}
#[test]
fn transitions() {
    let mut l = Lab::default();
    l.act(4, "Enum");
    l.act(4, "Ratified");
    assert_eq!(l.phase, 0);
    l.act(4, "Open");
    l.act(4, "Ratified");
    assert_eq!(l.phase, 2);
    l.act(4, "Cancelled");
    assert_eq!(l.phase, 2);
}
