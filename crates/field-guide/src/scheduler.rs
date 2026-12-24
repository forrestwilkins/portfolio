use super::*;
#[derive(Default)]
pub struct Scheduler {
    running: [bool; 2],
    locks: [usize; 2],
    waiting: [usize; 2],
    selected: usize,
    queue: usize,
    unbounded: bool,
    message: String,
}
pub const CONTROLS: &[&str] = &[
    "Task A",
    "Task B",
    "Start",
    "Pause task",
    "Room",
    "Log",
    "Release",
    "Send",
    "Receive",
    "Bounded",
    "Unbounded",
];
impl Scheduler {
    pub fn act(&mut self, a: &str) {
        let i = self.selected;
        self.message.clear();
        match a {
            "Task A" => self.selected = 0,
            "Task B" => self.selected = 1,
            "Start" => self.running[i] = true,
            "Pause task" => self.running[i] = false,
            "Bounded" if self.queue <= 3 => self.unbounded = false,
            "Bounded" => self.message = "Drain to three messages first.".into(),
            "Unbounded" => self.unbounded = true,
            "Release" => {
                self.waiting[i] = 0;
                for lock in &mut self.locks {
                    if *lock == i + 1 {
                        *lock = 0
                    }
                }
                for j in 0..2 {
                    let w = self.waiting[j];
                    if w > 0 && self.locks[w - 1] == 0 {
                        self.waiting[j] = 0
                    }
                }
            }
            _ if !self.running[i] || self.waiting[i] != 0 => {
                self.message = "Start the task or resolve its lock wait.".into()
            }
            "Room" | "Log" => {
                let k = usize::from(a == "Log");
                if self.locks[k] == 0 {
                    self.locks[k] = i + 1
                } else if self.locks[k] != i + 1 {
                    self.waiting[i] = k + 1
                }
            }
            "Send" if self.queue < 3 || self.unbounded => self.queue += 1,
            "Send" => self.message = "Backpressure · full queue, send deferred.".into(),
            "Receive" if self.queue > 0 => self.queue -= 1,
            _ => self.message = "Queue empty.".into(),
        }
    }
    pub fn render(&self) -> String {
        let names = ["free", "A", "B"];
        let mut s = "<h3>Chat dispatcher</h3>".to_string();
        for i in 0..2 {
            let state = if self.waiting[i] > 0 {
                ["", "waiting for room", "waiting for log"][self.waiting[i]]
            } else if self.running[i] {
                "running"
            } else {
                "paused"
            };
            s += &format!(
                "<div class='track'>{} {} → {state}</div>",
                if self.selected == i { "▶" } else { "　" },
                names[i + 1]
            );
        }
        format!("{s}<p>Room → {}　Log → {}</p><pre>Mailbox [{}] {} / {}</pre>{}<p role='status'>{} {}</p>",names[self.locks[0]],names[self.locks[1]],"■".repeat(self.queue.min(15)),self.queue,if self.unbounded{"∞"}else{"3"},buttons(CONTROLS),if self.waiting.iter().all(|w|*w>0){"Deadlock. Release cancels the selected lock attempt and frees its guards. Retry the other request."}else{""},self.message)
    }
}
#[test]
fn deadlock() {
    let mut s = Scheduler::default();
    for a in [
        "Start", "Room", "Task B", "Start", "Log", "Room", "Task A", "Log",
    ] {
        s.act(a)
    }
    assert!(s.render().contains("Deadlock"));
    s.act("Release");
    assert_eq!(s.waiting, [0, 0]);
}
