use crate::AppState;
use axum::{
    Json,
    extract::{
        State, WebSocketUpgrade,
        ws::{Message, WebSocket},
    },
    http::StatusCode,
    response::Response,
};
use chrono::Utc;
use redis::{AsyncCommands, aio::ConnectionManager, streams::StreamRangeReply};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashSet;
use uuid::Uuid;

const STREAM: &str = "interactions:draw";

#[derive(Serialize, Deserialize)]
struct Path {
    id: String,
    points: Vec<Point>,
}

#[derive(Serialize, Deserialize)]
struct Point {
    x: f64,
    y: f64,
}

#[derive(Deserialize)]
struct Request {
    request: String,
    channel: String,
    token: String,
    body: Option<Path>,
}

#[derive(Clone)]
pub(super) struct Event {
    channel: &'static str,
    origin: Option<Uuid>,
    payload: String,
}

impl AppState {
    fn publish(&self, channel: &'static str, origin: Option<Uuid>, body: Value) {
        let _ = self.events.send(Event {
            channel,
            origin,
            payload: json!({"channel":channel,"body":body}).to_string(),
        });
    }
}

pub(super) async fn history(
    State(mut state): State<AppState>,
) -> Result<Json<Vec<Value>>, StatusCode> {
    let rows: StreamRangeReply = state
        .redis
        .xrange_all(STREAM)
        .await
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?;
    Ok(Json(
        rows.ids
            .into_iter()
            .filter_map(|row| {
                let path: Path = serde_json::from_str(&row.get::<String>("path")?).ok()?;
                Some(json!({"id":row.id,"message":path}))
            })
            .collect(),
    ))
}

pub(super) async fn clear(State(mut state): State<AppState>) -> Result<StatusCode, StatusCode> {
    state
        .redis
        .del::<_, ()>(STREAM)
        .await
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?;
    state.publish("draw:clear", None, json!({"clear":true}));
    Ok(StatusCode::NO_CONTENT)
}

pub(super) async fn cleanup(mut redis: ConnectionManager) {
    loop {
        let now = Utc::now();
        let midnight = now
            .date_naive()
            .succ_opt()
            .unwrap()
            .and_hms_opt(0, 0, 0)
            .unwrap()
            .and_utc();
        tokio::time::sleep((midnight - now).to_std().unwrap()).await;
        let cutoff = (Utc::now() - chrono::Duration::days(1)).timestamp_millis();
        if let Err(error) = redis::cmd("XTRIM")
            .arg(STREAM)
            .arg("MINID")
            .arg(cutoff)
            .query_async::<usize>(&mut redis)
            .await
        {
            eprintln!("Could not trim drawings: {error}");
        }
    }
}

pub(super) async fn connect(State(state): State<AppState>, upgrade: WebSocketUpgrade) -> Response {
    upgrade
        .max_message_size(65536)
        .on_upgrade(move |socket| session(socket, state))
}

async fn handle(
    state: &mut AppState,
    id: Uuid,
    channels: &mut HashSet<String>,
    text: &str,
) -> Result<(), &'static str> {
    let request: Request = serde_json::from_str(text).map_err(|_| "Invalid request")?;
    if request.token.is_empty() || !matches!(request.channel.as_str(), "draw" | "draw:clear") {
        return Err("Invalid subscription");
    }
    match request.request.as_str() {
        "SUBSCRIBE" => {
            channels.insert(request.channel);
        }
        "UNSUBSCRIBE" => {
            channels.remove(&request.channel);
        }
        "PUBLISH" if request.channel == "draw" => {
            let path = request
                .body
                .filter(|p| !p.points.is_empty() && !p.id.is_empty())
                .ok_or("Invalid path")?;
            redis::cmd("XADD")
                .arg(STREAM)
                .arg("MAXLEN")
                .arg("~")
                .arg(10000)
                .arg("*")
                .arg("userId")
                .arg(request.token)
                .arg("path")
                .arg(json!(path).to_string())
                .query_async::<String>(&mut state.redis)
                .await
                .map_err(|_| "Cannot save path")?;
            state.publish("draw", Some(id), json!(path));
        }
        _ => return Err("Invalid request type"),
    }
    Ok(())
}

async fn session(mut socket: WebSocket, mut state: AppState) {
    let mut events = state.events.subscribe();
    let mut channels = HashSet::new();
    let id = Uuid::new_v4();
    loop {
        let payload = tokio::select! {
            message = socket.recv() => match message {
                Some(Ok(Message::Text(text))) => {
                    match handle(&mut state, id, &mut channels, &text).await {
                        Ok(()) => continue,
                        Err(error) => json!({ "error": error }).to_string(),
                    }
                }
                Some(Ok(Message::Ping(_) | Message::Pong(_))) => continue,
                _ => break,
            },
            event = events.recv() => {
                let Ok(event) = event else { break };
                if event.origin == Some(id) || !channels.contains(event.channel) {
                    continue;
                }
                event.payload
            }
        };
        if socket.send(Message::Text(payload.into())).await.is_err() {
            break;
        }
    }
}
