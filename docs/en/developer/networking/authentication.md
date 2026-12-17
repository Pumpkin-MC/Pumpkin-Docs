# Authentication

## Why Is Authentication Necessary?

Offline accounts, that is, accounts generated from a player's username without contacting an authorization or authentication server, can have any nickname chosen. This, without additional plugins, means that players can impersonate other players, including those with operator permissions.

## Offline Server

By default, `online_mode` is enabled in the configuration (`[networking.java]` / `[networking.bedrock]`). This enables authentication, disabling offline accounts. If you want to allow offline accounts, you can disable `online_mode` in `pumpkin.toml`.

## How Yggdrasil Auth Works

1. The client gets an authentication token and UUID from the launcher.
2. The client, during loading, fetches data from the authorization/authentication server using the authentication token, such as various signing keys and the list of blocked servers.
3. The client, when joining the server, sends a join request to the authorization/authentication servers. Mojang servers can deny this request if the account is banned.
4. The client sends its identification to the server in a packet.
5. The server, based on this identification, sends a `hasJoined` request to the authorization/authentication servers. If it succeeds, it obtains the player information, such as the skin.

## Custom Authentication Server

Pumpkin supports custom authentication servers and fallbacks configured in `pumpkin.toml` under `[networking.java.authentication]`.

### How Pumpkin Authentication Works

1. **GET Request**: Pumpkin sends a GET request to the specified authentication URL.
2. **Status Code 200**: If the authentication is successful, the server responds with a status code of 200.
3. **Parse JSON Game Profile**: Pumpkin parses the JSON game profile returned in the response.

### Game Profile

These type definitions come from `pumpkin_core::net`, `pumpkin_protocol` and `pumpkin_util`. The deserializer `from_vec` wraps the properties in `ArcSwap`. Read the current snapshot with `profile.properties.load()`.

```rust
#[derive(Deserialize, Debug)]
pub struct GameProfile {
    pub id: Uuid,
    pub name: String,
    #[serde(deserialize_with = "from_vec")]
    pub properties: ArcSwap<Vec<Property>>,
    #[serde(rename = "profileActions")]
    pub profile_actions: Option<Vec<ProfileAction>>,
}
```

#### Property

```rust
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
pub struct Property {
    pub name: Box<str>,
    pub value: Box<str>,
    pub signature: Option<Box<str>>,
}
```

#### Profile Action

```rust
#[derive(Deserialize, Serialize, Clone, Debug, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ProfileAction {
    ForcedNameChange,
    UsingBannedSkin,
}
```
