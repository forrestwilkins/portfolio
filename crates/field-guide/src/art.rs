pub fn crab(error: bool, chapter: usize) -> String {
    let mut pixels = String::new();
    for (y, row) in [
        "       kk     kk       ",
        "  o  o kwk   kwk o  o  ",
        " oo oo kkk   kkk oo oo ",
        " ooooo  k     k  ooooo ",
        "  rrr  ooooooo oo rrr  ",
        "    ooooyyyyyyyoooo    ",
        "    rooooooooooooor    ",
        "   oooroookkkooorooo   ",
        "  oo orrrrrrrrrrro oo  ",
        "  r oo  rrrrrrr  oo r  ",
        "    r  oo     oo  r    ",
        "      rr       rr      ",
    ]
    .iter()
    .enumerate()
    {
        for (x, v) in row.chars().enumerate() {
            let color = match v {
                'o' => "#ff682b",
                'r' => "#ba381f",
                'y' => "#ffa658",
                'k' => "#122320",
                'w' => "#fffbee",
                _ => continue,
            };
            pixels += &format!(
                "<rect x='{x}' y='{}' width='1' height='1' fill='{color}'/>",
                y + 4
            )
        }
    }
    let hat = if error {
        "<path fill='#d32d15' d='M11 0h2v3h-2zM11 4h2v1h-2z'/>"
    } else if chapter % 2 == 1 {
        "<path fill='#28988b' d='M8 4h9v1H8zM10 2h5v2h-5z'/>"
    } else {
        ""
    };
    format!("<svg class='crab' viewBox='0 0 23 17' shape-rendering='crispEdges' aria-hidden='true'>{pixels}{hat}</svg>")
}
pub fn cover() -> String {
    let mut marks = String::new();
    for i in 0..48 {
        let x = i * 79 % 490 + 24;
        let y = i * 31 % 195 + 18;
        marks += &format!("<path d='M{x} {y}h4m-2 -2v4' stroke='#fcf3ce'/>");
    }
    for i in 0..17 {
        marks += &format!(
            "<path d='M270 246L{} 514 M0 {}H540' stroke='#468075'/>",
            i * 108 - 600,
            246 + i * i
        );
    }
    let mut keys = String::new();
    for i in 0..4 {
        for j in 0..11 {
            keys += &format!(
                "<rect x='{}' y='{}' width='13' height='8' fill='{}'/>",
                j * 16,
                i * 11,
                if j == 10 { "#f5793d" } else { "#fdf0ca" }
            )
        }
    }
    format!(
        r##"<svg viewBox="0 0 540 514" role="img" aria-label="A pixel crab visits a retro workstation showing a borrowed string">
 <rect width="540" height="514" fill="#133431"/>{marks}
 <circle cx="370" cy="159" r="120" fill="#ff8648"/>
 <path stroke="#143531" stroke-width="6" d="M250 180H490M250 196H490M250 213H490M250 231H490M250 246H490M250 260H490M250 274H490"/>
 <path fill="#295b54" d="M0 200h22v-19h20v-22h19v-22h27v21h24v24h30v32h58v32H0zM394 246v-29h40v-20h22v-18h23v-21h24v24h37v64z"/>
 <g stroke="#102724" stroke-width="4" stroke-linejoin="round">
 <path fill="#0b2422" d="M35 341l220-70 231 79-227 106z"/>
 <g transform="matrix(1 .26 0 1 88 88)">
 <path fill="#b6ad8f" d="M0 0l99-54h178v198l-96 66H0z"/>
 <path fill="#fbebbf" d="M0 0l99-54h178L183 0z"/>
 <rect width="185" height="210" fill="#f5dca6" rx="9"/>
 <rect x="15" y="16" width="155" height="124" fill="#a79676" rx="12"/>
 <rect x="23" y="23" width="139" height="110" fill="#153733" rx="14"/>
 <path d="M0 155h185M74 178h91m-28 9h20M195 4l72-41m-72 50l72-41m-72 50l72-41m-72 50l72-41m-72 50l72-41"/>
 <rect x="17" y="170" width="22" height="17" fill="#fe7737"/>
 <g fill="#a4efc2" stroke="none"><text x="90" y="64">let b = &amp;a;</text><text x="63" y="94">&gt; _</text></g>
 </g>
 <g transform="matrix(1 .28 -1 .52 114 326)"><rect x="-8" y="-6" width="190" height="56" fill="#ac9b7d"/><g stroke-width="1">{keys}</g></g>
 </g><svg x="293" y="267" width="215" height="166">{}</svg>
 <text x="270" y="490" fill="#ffebbe">FIG. 00　 /　 THE BORROW CHECKER</text></svg>"##,
        crab(false, 0)
    )
}
