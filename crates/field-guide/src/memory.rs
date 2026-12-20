use super::*;
#[derive(Default, Clone)]
pub struct Memory {
    pub owner: usize,
    pub readers: usize,
    pub exclusive: bool,
    pub cloned: bool,
    pub copied: bool,
    pub angle: i32,
    pub zoom: i32,
    pub trace: Vec<String>,
    pub error: String,
}
pub const STEPS: &[&str] = &[
    "Create String",
    "Borrow",
    "Borrow",
    "Borrow mutably",
    "End loans",
    "Move",
    "Use a",
    "Clone",
    "Copy length",
    "End scope",
];
impl Memory {
    pub fn act(&mut self, a: &str) {
        self.error.clear();
        let loan = self.readers > 0 || self.exclusive;
        let line = match a {
            "Rotate left" => {
                self.angle -= 1;
                return;
            }
            "Rotate right" => {
                self.angle += 1;
                return;
            }
            "Zoom in" => {
                self.zoom = (self.zoom + 1).min(3);
                return;
            }
            "Zoom out" => {
                self.zoom = (self.zoom - 1).max(-3);
                return;
            }
            "Create String" if self.owner == 0 => {
                self.owner = 1;
                "let mut a = String::from(\"ink\");".into()
            }
            _ if self.owner == 0 => {
                self.error = "Create a String first.".into();
                return;
            }
            "Use a" if self.owner == 2 => {
                self.error = "println!(\"{a}\"); → E0382 · borrow of moved value: a".into();
                return;
            }
            "Use a" if !self.exclusive => "println!(\"{a}\");".into(),
            "Move" if self.owner == 1 && loan => {
                self.error =
                    "let b = a; → E0505 · cannot move out of a because it is borrowed".into();
                return;
            }
            "Move" if self.owner == 1 => {
                self.owner = 2;
                "let mut b = a;".into()
            }
            "Borrow" if self.exclusive => {
                self.error = "E0502 · shared access overlaps a mutable loan".into();
                return;
            }
            "Borrow" => {
                self.readers += 1;
                format!("let r{} = &{};", self.readers, self.name())
            }
            "Borrow mutably" if self.readers > 0 => {
                self.error=format!("let w = &mut {}; → E0502 · cannot borrow as mutable because it is also borrowed as immutable",self.name());
                return;
            }
            "Borrow mutably" if !loan => {
                self.exclusive = true;
                format!("let w = &mut {};", self.name())
            }
            "End loans" if loan => {
                let line = self.last_use();
                self.readers = 0;
                self.exclusive = false;
                line
            }
            "Clone" if !self.exclusive && !self.cloned => {
                self.cloned = true;
                format!("let c = {}.clone();", self.name())
            }
            "Copy length" if !self.exclusive && !self.copied => {
                self.copied = true;
                format!("let n = {}.len(); let m = n;", self.name())
            }
            "End scope" => {
                self.owner = 0;
                self.readers = 0;
                self.exclusive = false;
                self.cloned = false;
                self.copied = false;
                "}".into()
            }
            _ => {
                self.error =
                    "That step needs a different state. End active loans or start a fresh scope."
                        .into();
                return;
            }
        };
        if a == "Create String" {
            self.trace.push("{".into())
        }
        self.trace.push(line);
    }
    fn last_use(&self) -> String {
        if self.exclusive {
            "w.push('!');".into()
        } else {
            (1..=self.readers)
                .map(|i| format!("println!(\"{{r{i}}}\");"))
                .collect::<Vec<_>>()
                .join("\n")
        }
    }
    fn name(&self) -> &str {
        if self.owner == 1 {
            "a"
        } else {
            "b"
        }
    }
    pub fn render(&self) -> String {
        let status = if self.owner == 0 {
            "No live allocations".into()
        } else {
            format!(
                "Owner {} · {} shared · {} exclusive · {} buffer(s){}",
                self.name(),
                self.readers,
                self.exclusive as u8,
                1 + self.cloned as u8,
                if self.copied { " · n = m (Copy)" } else { "" }
            )
        };
        let mut lines = self.trace.clone();
        if self.owner != 0 {
            lines.push(self.last_use());
            lines.push("}".into())
        }
        format!("{}<p>{status}</p>{}{}<p role='status' class='error'>{}</p><small>Rust / simulated · precomputed diagnostics</small><pre>{}</pre>",scene(self),buttons(&["Rotate left","Rotate right","Zoom out","Zoom in"]),buttons(&["Create String","Move","Use a","Borrow","Borrow mutably","End loans","Clone","Copy length","End scope"]),esc(&self.error),esc(&lines.join("\n")))
    }
}
pub fn scene(m: &Memory) -> String {
    let angle = 0.48 + m.angle as f64 * 0.24;
    let (s, c) = angle.sin_cos();
    let project = |x: f64, y: f64, z: f64| {
        let depth = s * x + c * z;
        let scale = (42. + m.zoom as f64 * 3.) * 14. / (16. - depth * 0.8 - y * 0.6);
        (
            260. + (c * x - s * z) * scale,
            141. + (depth * 0.6 - y * 0.8) * scale,
            depth,
        )
    };
    let mut shapes = Vec::new();
    let mut labels = String::new();
    let mut links = String::new();
    for side in [-1., 1.] {
        let x = side * 2.55;
        let (px, py, _) = project(x, 0., 0.);
        labels += &format!(
            "<text x='{px}' y='{}'>{}</text>",
            (py + 76.).min(290.),
            if side < 0. { "STACK" } else { "HEAP" }
        );
        for j in 0..=2 {
            if j == 1 && m.owner == 0 || j == 2 && !m.cloned {
                continue;
            }
            let y = if j == 0 { -0.6 } else { 0. };
            let z = if j == 0 {
                0.
            } else if j == 1 {
                -0.68
            } else {
                0.78
            };
            let (w, d, h) = if j == 0 {
                (1.48, 1.64, 0.22)
            } else {
                (1.06, 0.57, 0.69)
            };
            let mut p = Vec::new();
            for k in 0..8 {
                p.push(project(
                    x + if k & 1 == 0 { -w } else { w },
                    y + if k & 4 == 0 { 0. } else { h },
                    z + if k & 2 == 0 { -d } else { d },
                ))
            }
            let colors = if j == 0 {
                ["#546562", "#324541", "#95aaa0"]
            } else if j == 2 {
                ["#328572", "#215948", "#9ce1bd"]
            } else {
                ["#de5224", "#923820", "#ffab64"]
            };
            for (f, idx) in [
                [0, 1, 5, 4],
                [2, 3, 7, 6],
                [0, 2, 6, 4],
                [1, 3, 7, 5],
                [4, 5, 7, 6],
            ]
            .iter()
            .enumerate()
            {
                let points = idx
                    .iter()
                    .map(|&k| format!("{:.1},{:.1} ", p[k].0, p[k].1))
                    .collect::<String>();
                let depth = idx.iter().map(|&k| p[k].2).sum::<f64>() / 4.;
                shapes.push((
                    j,
                    depth,
                    format!(
                        "<polygon class='layer{j}' points='{points}' fill='{}'/>",
                        colors[f / 2]
                    ),
                ))
            }
            if j > 0 {
                let (a, b, _) = project(x, h, z);
                let name = if side > 0. {
                    "UTF-8"
                } else if j == 1 {
                    m.name()
                } else {
                    "c"
                };
                labels += &format!("<text x='{a}' y='{}' fill='#172621'>{name}</text>", b + 4.);
                if side < 0. {
                    let (u, v, _) = project(-x, h, z);
                    links +=
                        &format!("<path d='M{a} {b} L{u} {v}' stroke='#ff8136' stroke-width='3'/>");
                    if j == 1 {
                        for i in 0..(m.readers + m.exclusive as usize).min(5) {
                            let yy = (b - 45.).max(74.) - i as f64 * 14.;
                            links+=&format!("<path d='M{a} {yy} Q{u} {yy} {u} {v}' stroke='#69ccff' stroke-dasharray='5 3' fill='none'/><text x='{a}' y='{yy}'>{}</text>",if m.exclusive{"&amp;mut".into()}else{format!("r{}",i+1)})
                        }
                    }
                }
            }
        }
    }
    shapes.sort_by(|a, b| a.0.min(1).cmp(&b.0.min(1)).then(a.1.total_cmp(&b.1)));
    format!("<svg class='scene' viewBox='0 0 520 300' aria-hidden='true'><g stroke='#142321' stroke-linejoin='round' stroke-width='1.5' style='filter:drop-shadow(0 9px 0 #091a1980)'>{}</g>{links}{labels}</svg>",shapes.into_iter().map(|x|x.2).collect::<String>())
}
#[test]
fn loans() {
    let mut m = Memory::default();
    for a in STEPS {
        m.act(a);
        match *a {
            "Borrow mutably" => assert!(m.error.contains("E0502")),
            "Use a" => assert!(m.error.contains("E0382")),
            _ => assert!(m.error.is_empty()),
        }
    }
    assert_eq!(m.owner, 0);
}
#[test]
fn verify_listings_with_rustc() {
    fn compile(code: &str, diagnostic: Option<&str>) {
        use std::{
            io::Write,
            process::{Command, Stdio},
        };
        let mut child = Command::new("rustc")
            .args([
                "--edition=2021",
                "--emit=metadata",
                "-o",
                "target/lesson.rmeta",
                "-",
            ])
            .stdin(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap();
        writeln!(child.stdin.take().unwrap(), "fn main() {{ {code} }}").unwrap();
        let output = child.wait_with_output().unwrap();
        let errors = String::from_utf8_lossy(&output.stderr);
        if let Some(id) = diagnostic {
            assert!(!output.status.success() && errors.contains(id), "{errors}")
        } else {
            assert!(output.status.success(), "{errors}")
        }
    }
    let mut m = Memory::default();
    for step in STEPS {
        m.act(step)
    }
    compile(&m.trace.join("\n"), None);
    compile(
        r#"let mut a=String::new(); let r=&a; let w=&mut a; println!("{r}");"#,
        Some("E0502"),
    );
    compile(
        r#"let a=String::new(); let b=a; println!("{a}");"#,
        Some("E0382"),
    );
    compile(
        r#"let a=String::new(); let r=&a; let b=a; println!("{r}");"#,
        Some("E0505"),
    );
    compile(r#"let n:u32; println!("{n}");"#, Some("E0381"));
    for i in [2, 5, 7, 8, 11] {
        let listing = BOOK[i]
            .2
            .split_once("<pre>")
            .unwrap()
            .1
            .split_once("</pre>")
            .unwrap()
            .0;
        compile(
            &listing
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">"),
            None,
        )
    }
}
