use crate::AppState;
use axum::{
    Json,
    extract::State,
    http::{HeaderMap, StatusCode, header::AUTHORIZATION},
};
use hmac::{Hmac, Mac};
use redis::AsyncCommands;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use subtle::ConstantTimeEq;
use uuid::Uuid;

type Reply = Result<Json<Value>, (StatusCode, Json<Value>)>;

fn locked(status: StatusCode) -> (StatusCode, Json<Value>) {
    (status, Json(json!({"unlocked":false})))
}

fn access_key(pin: &str, token: &str) -> String {
    let mut mac =
        Hmac::<Sha256>::new_from_slice(pin.as_bytes()).expect("HMAC accepts any key length");
    mac.update(token.as_bytes());
    format!("slots:access:{:x}", mac.finalize().into_bytes())
}

pub(super) async fn unlock(State(mut state): State<AppState>, Json(body): Json<Value>) -> Reply {
    let Some((expected, pin)) = state.pin.as_deref().zip(body["pin"].as_str()) else {
        return Err(locked(StatusCode::UNAUTHORIZED));
    };
    if !bool::from(Sha256::digest(expected).ct_eq(&Sha256::digest(pin))) {
        return Err(locked(StatusCode::UNAUTHORIZED));
    }
    let token = Uuid::new_v4().to_string();
    state
        .redis
        .set_ex::<_, _, ()>(access_key(expected, &token), 1, 30 * 24 * 3600)
        .await
        .map_err(|_| locked(StatusCode::SERVICE_UNAVAILABLE))?;
    Ok(Json(json!({"unlocked":true,"token":token})))
}

#[derive(Deserialize)]
struct Game {
    #[serde(default = "default_title")]
    title: String,
    reels: [Reel; 3],
}

fn default_title() -> String {
    "Slots".into()
}

#[derive(Deserialize, Serialize)]
struct Reel {
    label: String,
    options: Vec<String>,
}

async fn load_game() -> Option<Game> {
    let source = tokio::fs::read_to_string("content/content.yaml")
        .await
        .ok()?;
    parse_game(&source)
}

fn parse_game(source: &str) -> Option<Game> {
    let mut content: Value = serde_yaml_ng::from_str(source).ok()?;
    let game: Game = serde_json::from_value(content.get_mut("slots")?.take()).ok()?;
    if game.title.trim().is_empty()
        || game.reels.iter().any(|reel| {
            reel.label.trim().is_empty()
                || reel.options.is_empty()
                || reel.options.iter().any(|s| s.trim().is_empty())
        })
    {
        return None;
    }
    Some(game)
}

pub(super) async fn reels(State(mut state): State<AppState>, headers: HeaderMap) -> Reply {
    let bearer = headers
        .get(AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split_once(' '))
        .filter(|(scheme, token)| {
            scheme.eq_ignore_ascii_case("bearer")
                && !token.is_empty()
                && !token.contains(char::is_whitespace)
        });
    let Some((pin, (_, token))) = state.pin.as_deref().zip(bearer) else {
        return Err(locked(StatusCode::UNAUTHORIZED));
    };
    let allowed: bool = state
        .redis
        .exists(access_key(pin, token))
        .await
        .map_err(|_| locked(StatusCode::SERVICE_UNAVAILABLE))?;
    if !allowed {
        return Err(locked(StatusCode::UNAUTHORIZED));
    }
    let game = load_game()
        .await
        .ok_or_else(|| locked(StatusCode::SERVICE_UNAVAILABLE))?;
    Ok(Json(
        json!({"unlocked":true,"title":game.title.trim(),"reels":game.reels}),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redis_keys_match_the_node_backend() {
        assert_eq!(
            access_key("test-pin", "example-token"),
            "slots:access:1abe5f26742238641e901f66d11ba848daf9e5eaccad7b7b6912c1275199edd6"
        );
    }

    #[test]
    fn only_three_valid_reels_unlock() {
        let source = "slots:
  reels:
    - {label: First, options: [A]}
    - {label: Second, options: [B]}
    - {label: Third, options: [C]}";
        assert_eq!(parse_game(source).unwrap().title, "Slots");
        for invalid in ["[]", "[' ']", "[10]"] {
            assert!(parse_game(&source.replace("[C]", invalid)).is_none());
        }
        assert!(parse_game("slots: { reels: [] }").is_none());
        assert!(parse_game("[]").is_none());
    }
}
