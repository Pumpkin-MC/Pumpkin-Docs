# NetherNet WebRTC Transport

**NetherNet** carries Bedrock game traffic over WebRTC. In Pumpkin 0.3 the listener uses a shared address for TCP signaling and UDP status and ICE traffic.

Pumpkin provides a native NetherNet implementation in [`crates/pumpkin-core/src/net/bedrock/nethernet.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/nethernet.rs).

---

## Architectural Layers

| Layer | Implementation | Responsibility |
| :--- | :--- | :--- |
| **HTTP signaling** | Axum (`endpoint.rs`) | `GET /v1/join` and `POST /v1/join/{network_id}` |
| **NAT Traversal** | ICE Agent | Coordinates STUN/TURN binding discovery and hole punching |
| **Transport Security** | DTLS Handshake | Generates ephemeral session keys and secures the WebRTC transport using ECDSA P-384 keys |
| **Data Delivery** | WebRTC DataChannels | Unordered/ordered datagram channels streaming standard Bedrock game batches to the dispatcher |

---

## Core Components in Pumpkin

Pumpkin's NetherNet subsystem is divided into four distinct modules:

### 1. Cryptographic Identity (`nethernet-key.der`)
- Pumpkin generates and loads a **NIST P-384 ECDSA private key** (`nethernet-key.der`).
- Used to cryptographically sign session descriptions (SDP offers and answers), authenticating the server's identity to connecting clients.
- Encoded using standard PKCS#8 DER formatting.

### 2. HTTP Signaling Router (`endpoint.rs`)
Signaling is handled over HTTP via an [Axum](https://github.com/tokio-rs/axum) router:

- `GET /v1/join` returns the server description. `/join`, `/v1/ping`, `/ping` and `/status` also serve this response.
- `POST /v1/join/{network_id}` accepts a client SDP offer and returns the SDP answer. `ice_router.rs` routes ICE traffic.

### 3. Local Network Discovery (`discovery.rs`)
- Listens and broadcasts availability on the local subnet via UDP multicast.
- Allows Bedrock clients on the same Wi-Fi or LAN to discover and connect to the Pumpkin server automatically without entering an IP address.

### 4. DataChannel Packet Streaming
- Once the WebRTC peer connection transitions to the `Connected` state, an ordered, reliable **WebRTC DataChannel** is opened.
- Bedrock batch packets (`0xfe`) flow bidirectionally through the DataChannel directly into Pumpkin's `incoming_game_packet_send` channel.

---

## Configuration in `pumpkin.toml`

NetherNet is configured under `[networking.bedrock.nethernet]` in `pumpkin.toml`:

```toml
[networking.bedrock]
enabled = true

[networking.bedrock.nethernet]
enabled = true
address = "0.0.0.0:19132"
external_ip = ""
identity_key = "nethernet-key.der"
stun_servers = []
```
