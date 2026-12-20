pub const PATCHES:&[(&str,&str,&str,&str)]=&[
("Performance · read once","print_name(user.name.clone());","Borrow &str|Clone again","A synchronous reader can borrow. An independently retained snapshot may need a clone."),
("Security · external request","db.delete(id).await?;","Hide the button|Authorize this actor and row","Enforce policy at the write boundary. UI visibility cannot constrain API callers."),
("Correctness · optional header","let token = header.unwrap();","Return a typed error|Use expect","Both panic paths make malformed input disruptive. An internal proven invariant could justify expect."),
("Maintainability · one input","fn view<'a>(s: &'a str) -> &'a str","Add a second lifetime|Elide the lifetime","One input reference makes the relationship unambiguous. Multiple sources may require names."),
("Performance · async worker","std::thread::sleep(delay);","Use Tokio sleep|Increase delay","A timer yields instead of occupying a worker thread."),
("Liveness · slow socket","room.lock().await.send_all().await;","Use a wider lock|Snapshot senders then unlock","A network wait can stall every writer. Check membership again if revocation must be immediate."),
("Availability · slow consumer","let (tx, rx) = unbounded_channel();","Bound capacity and define overload|Retry forever","Backlogs consume memory. Decide whether to wait, reject or coalesce."),
("Correctness · required cleanup","tokio::spawn(flush());","Ignore the handle|Join during shutdown","Detached work may vanish at runtime exit. Cancellation needs an explicit deadline and recovery policy."),
("Diagnostics · database failure","let row = lookup().await.ok();","Propagate with context|Treat failure as missing","Preserve operational errors internally while redacting sensitive details at the boundary."),
("Correctness · transfer","debit().await?; credit().await?;","Retry both blindly|Use one database transaction","Separate commits can leave partial transfers. External services may require durable compensation."),
("Performance · list endpoint","for id in ids { fetch(id).await?; }","Batch with a size limit|Spawn every query","Reduce round trips without saturating the pool. Preserve ordering and authorization."),
("Design · single writer","Arc<Mutex<Arc<Mutex<Room>>>>","Add another layer|Let one task own Room","A mailbox can simplify ownership. A small synchronous critical section may still favor a mutex."),
("Supply chain · standard parse","custom_number_crate::parse_u32(s)","Check s.parse::<u32>() first|Add a parser framework","Compare accepted formats before removing dependencies. Standard parsing may cover the contract."),
("Compiler · later use","let b = a; println!(\"{a}\");","Borrow a earlier then move it anyway|Print b for a moved String","The original binding lost ownership. For Copy data both bindings could remain usable."),
("Maintenance · one concrete backend","Factory<Adapter<Provider<RealDb>>>","Start with the concrete store|Generalize every layer","Keep an abstraction when it provides an actual substitution point or policy boundary.")
];
pub fn render(i: usize, pick: usize) -> String {
    let (title, code, choices, why) = PATCHES[i];
    let feedback = if pick == 0 {
        String::new()
    } else {
        format!(
            "{} {why}",
            if pick == i % 2 + 1 {
                "Good call."
            } else {
                "Reconsider."
            }
        )
    };
    format!("<h3>{title}</h3><small>Patch {} / {}</small><pre>{}</pre>{}<p role='status'>{feedback}</p>{}",i+1,PATCHES.len(),crate::esc(code),crate::buttons(&choices.split('|').collect::<Vec<_>>()),crate::buttons(&["Next patch"]))
}
