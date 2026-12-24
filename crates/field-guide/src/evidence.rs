pub struct Study {
    pub product: &'static str,
    pub date: &'static str,
    pub title: &'static str,
    pub url: &'static str,
    pub conditions: &'static str,
    pub metric: &'static str,
    pub values: &'static [(&'static str, f64)],
    pub caveat: &'static str,
}
pub const STUDIES:&[Study]=&[
 Study{product:"Peng et al. · Copilot",date:"2023-02-13",title:"The Impact of AI on Developer Productivity: Evidence from GitHub Copilot",url:"https://arxiv.org/abs/2302.06590",conditions:"Developers raced to implement a JavaScript HTTP server in a controlled experiment. The authors report 55.8% faster completion with Copilot.",metric:"Completion time · control indexed to 100",values:&[("Control",100.),("Copilot",44.2)],caveat:"Derived index for one bounded task. Maintenance and review over time were outside the exercise."},
 Study{product:"METR · Repository work",date:"2025-07-10",title:"Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity",url:"https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/",conditions:"Experienced contributors working in familiar repositories took 19% longer with early 2025 AI tools allowed.",metric:"Task time · unaided indexed to 100",values:&[("Unaided",100.),("AI allowed",119.)],caveat:"Derived index. Familiarity, tool generation and project standards limit generalization. These studies cannot establish a trend."},
 Study{product:"Anthropic · Learning Trio",date:"2026-01-29",title:"How AI assistance impacts the formation of coding skills",url:"https://www.anthropic.com/research/AI-assistance-coding-skills",conditions:"After learning a Python async library, participants took a quiz. The assisted group struggled especially with debugging.",metric:"Mean quiz score (%)",values:&[("Hand coding",67.),("AI access",50.)],caveat:"A 17 percentage point gap on an immediate assessment. Long-term retention and transfer to Rust remain open questions."},
 Study{product:"Google · Android",date:"2022-12-01",title:"Memory Safe Languages in Android 13",url:"https://security.googleblog.com/2022/12/memory-safe-languages-in-android-13.html?hl=en_GB",conditions:"Incremental adoption. Native C and C++ coexist with new Rust code where low-level control matters. Reducing fresh memory-unsafe code limits exposure while avoiding mass rewrites.",metric:"Memory safety share of reported Android vulnerabilities (%)",values:&[("2019",76.),("2022",35.)],caveat:"A changing denominator, Kotlin adoption and other defenses complicate attribution. Legacy interfaces still need review."},
 Study{product:"Cloudflare · Pingora",date:"2022-09-14",title:"How we built Pingora, the proxy that connects Cloudflare to the Internet",url:"https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/",conditions:"Component replacement. Separate NGINX worker pools limited connection reuse. A Rust proxy let threads share pools safely. At equivalent production traffic Cloudflare reports about 70% less CPU.",metric:"CPU use · previous service indexed to 100",values:&[("Previous",100.),("Pingora ≈",30.)],caveat:"Derived index. Sharing connections and redesigning the threading model changed the workload. Building a proxy also means owning protocol edge cases."},
 Study{product:"AWS · Firecracker",date:"2018-11-26",title:"Firecracker – Lightweight Virtualization for Serverless Computing",url:"https://aws.amazon.com/blogs/aws/firecracker-lightweight-virtualization-for-serverless-computing/",conditions:"New system. Serverless workloads need VM isolation with fast startup. AWS built a small Rust virtual machine monitor on KVM, limiting device emulation and memory hazards.",metric:"Reported microVM launch time (ms)",values:&[("As little as",125.)],caveat:"Launch announcement best case. No percentile or equivalent baseline. A narrow device model trades generality for simplicity. This says nothing about guest application startup."},
 Study{product:"Discord · Read States",date:"2020-02-04",title:"Why Discord is switching from Go to Rust",url:"https://discord.com/blog/why-discord-is-switching-from-go-to-rust",conditions:"Service rewrite. Tracking unread messages meant keeping a large cache in Go. Periodic garbage collection coincided with latency spikes. Rust allowed explicit lifetimes while keeping the Cassandra backing store.",metric:"Request latency",values:&[],caveat:"Discord reports flatter latency after rollout and tuning. Matching eviction and persistence behavior mattered. Charts in the post show distributions over time, so we avoid extracting a single speedup."},
 Study{product:"Dropbox · Nucleus",date:"2020-03-09",title:"Rewriting the heart of our sync engine",url:"https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine",conditions:"Engine rewrite. Offline edits made the Python sync engine hard to reason about. Rust offered stronger types for state changes and native execution. The team also redesigned synchronization around explicit state and simulation.",metric:"Sync correctness",values:&[],caveat:"The team describes testing and deployment experience. No isolated language effect. Parallel development meant carrying fixes across engines."},
 Study{product:"Meta · Mononoke",date:"2021-04-29",title:"A brief history of Rust at Facebook",url:"https://engineering.fb.com/2021/04/29/developer-tools/rust/",conditions:"New server behind an existing protocol. Commit traffic strained Mercurial. Rust paired native performance with memory safety while clients kept speaking Mercurial and storage used Thrift.",metric:"Source control capacity",values:&[],caveat:"A production adoption account without a comparable benchmark here. Keeping the protocol stable reduced migration scope while the team invested in Rust infrastructure."}
];
fn width(value: f64, max: f64) -> f64 {
    100. * value / max
}
pub fn chart(i: usize) -> String {
    let s = &STUDIES[i];
    let max = s.values.iter().map(|v| v.1).fold(100., f64::max);
    let rows = s
        .values
        .iter()
        .map(|(name, v)| {
            format!(
                "<tr><th>{name}</th><td><i style='width:{}%'></i></td><td>{v}</td></tr>",
                width(*v, max)
            )
        })
        .collect::<String>();
    let table = if rows.is_empty() {
        String::new()
    } else {
        format!(
            "<table><caption>{}</caption><tbody>{rows}</tbody></table>",
            s.metric
        )
    };
    format!("<section><small>{} / Author reported</small><h3>{}</h3><p>{}</p>{table}<p>{}</p><a href='{}'>{} ↗</a></section>",s.date,s.product,s.conditions,s.caveat,s.url,s.title)
}
#[test]
fn evidence() {
    assert_eq!(width(30., 100.), 30.);
    for s in STUDIES {
        assert!(s.url.starts_with("https://") && s.date.len() == 10 && !s.caveat.is_empty());
        assert!(s.values.iter().all(|v| v.1 >= 0.));
    }
}

pub fn references() -> String {
    let entries = STUDIES
        .iter()
        .map(|s| format!("<li>{} · <a href='{}'>{}</a></li>", s.date, s.url, s.title))
        .collect::<String>();
    format!("<section><h2>Research references</h2><p>Reviewed 20 December 2026. See <a href='#production'>chapter seven</a> for evidence selection and chart methodology.</p><ul>{entries}</ul></section>")
}
