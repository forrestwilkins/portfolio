mod draw;
mod slots;

use axum::{
    Json, Router,
    http::{HeaderValue, StatusCode, header::CACHE_CONTROL},
    routing::{get, post},
};
use chrono::Utc;
use redis::{Client, ConnectionInfo, aio::ConnectionManager};
use serde_json::json;
use std::{env, error::Error};
use tokio::sync::broadcast;
use tower_http::{cors::CorsLayer, services::ServeDir, set_header::SetResponseHeaderLayer};
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    redis: ConnectionManager,
    pin: Option<String>,
    events: broadcast::Sender<draw::Event>,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv::dotenv().ok();
    let port: u16 = env::var("SERVER_PORT")
        .unwrap_or_else(|_| "3300".into())
        .parse()?;
    let cache = Client::open(ConnectionInfo {
        addr: redis::ConnectionAddr::Tcp(env::var("REDIS_HOST")?, env::var("REDIS_PORT")?.parse()?),
        redis: redis::RedisConnectionInfo {
            password: env::var("REDIS_PASSWORD").ok().filter(|s| !s.is_empty()),
            ..Default::default()
        },
    })?;
    let redis = cache.get_connection_manager().await?;
    tokio::spawn(draw::cleanup(redis.clone()));
    let state = AppState {
        redis,
        pin: env::var("SLOTS_PIN").ok().filter(|s| !s.is_empty()),
        events: broadcast::channel(512).0,
    };

    let api = Router::new()
        .route("/health", get(health))
        .route(
            "/auth",
            post(async || Json(json!({"token":Uuid::new_v4().to_string()}))),
        )
        .route("/slots/unlock", post(slots::unlock))
        .route("/slots/reels", get(slots::reels))
        .route("/interactions/draw", get(draw::history).delete(draw::clear))
        .fallback(async || StatusCode::NOT_FOUND)
        .layer(SetResponseHeaderLayer::overriding(
            CACHE_CONTROL,
            HeaderValue::from_static("no-store"),
        ));

    let files = ServeDir::new("dist/view").fallback(get(|uri: axum::http::Uri| async move {
        if uri.path().contains('.') {
            return Err(StatusCode::NOT_FOUND);
        }
        tokio::fs::read_to_string("dist/view/index.html")
            .await
            .map(axum::response::Html)
            .map_err(|_| StatusCode::NOT_FOUND)
    }));
    let app = Router::new()
        .route("/ws", get(draw::connect))
        .fallback_service(files)
        .layer(SetResponseHeaderLayer::overriding(
            CACHE_CONTROL,
            HeaderValue::from_static("no-cache"),
        ))
        .nest("/api", api)
        .layer(CorsLayer::permissive())
        .with_state(state);
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port)).await?;
    println!("Serving Portfolio on port {port}");
    axum::serve(listener, app).await?;
    Ok(())
}

async fn health() -> Json<serde_json::Value> {
    let timestamp = Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
    Json(json!({"status":"healthy","timestamp":timestamp}))
}
