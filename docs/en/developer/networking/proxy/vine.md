# Vine Modern Forwarding

**Vine** is a next-generation, high-performance Minecraft proxy written in Rust. Designed for ultra-low latency, multi-threading, and enterprise-grade security, Vine introduces modern cryptographic forwarding based on **Ed25519 asymmetric signatures** and **replay attack protection**.

Pumpkin provides native support for Vine forwarding in [`crates/pumpkin-core/src/net/proxy/vine.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/proxy/vine.rs).

---

## Why Vine Forwarding?

While Velocity's HMAC-SHA256 forwarding represents an improvement over legacy BungeeCord, it relies on a **symmetric shared secret**. If one backend server in a network is compromised, an attacker obtains the shared secret and can forge authenticated player logins across the entire server cluster.

Vine solves this with:
1. **Asymmetric Public-Key Cryptography (Ed25519)**: The proxy signs player data using its private key. Backend servers only store the proxy's **Public Key** (`public_key`). Even if a backend server is compromised, the attacker cannot forge identities to other servers.
2. **Replay Attack Protection (16-byte Challenge Nonce)**: Pumpkin generates a cryptographic random 16-byte nonce for each connection. The proxy must sign and return this nonce. Replaying a captured login packet is impossible.
3. **Timestamp Drift Window**: Transmits a Unix timestamp that must be within ±30 seconds of the backend's system clock (`MAX_TIMESTAMP_DRIFT_SECS = 30`).

---

## The Handshake Sequence

1. **Connection**: The player connects and authenticates with Vine. Vine opens a backend connection to Pumpkin and sends `SHandShake` and `SLoginStart`.
2. **Challenge Query**: Pumpkin generates a cryptographically random 16-byte nonce and sends `CLoginPluginRequest` on the `vine:player_info` channel.
3. **Asymmetric Signing**: Vine serializes the version, timestamp, the returned 16-byte nonce, the client IP address, and the player GameProfile. It signs this byte stream with its Ed25519 private key.
4. **Tri-fold Validation**: Vine replies with `SLoginPluginResponse`. Pumpkin verifies:
   - **Clock Skew**: The embedded timestamp is within ±30 seconds of UTC time.
   - **Nonce Check**: The signed nonce exactly matches the 16-byte challenge generated in step 2.
   - **Ed25519 Signature**: The signature is cryptographically valid against the configured `public_key`.
5. **Session Success**: If all three checks pass, Pumpkin applies the verified identity and emits `CLoginSuccess`.

---

## Wire Payload Structure

The `SLoginPluginResponse` data layout:

```text
┌─────────────────────────────────────────────────────────────┐
│ 64-byte Ed25519 Digital Signature                           │
├─────────────────────────────────────────────────────────────┤
│ Forwarding Protocol Version (VarInt: 1)                     │
├─────────────────────────────────────────────────────────────┤
│ Unix Timestamp in Seconds (u64)                             │
├─────────────────────────────────────────────────────────────┤
│ 16-byte Challenge Nonce                                     │
├─────────────────────────────────────────────────────────────┤
│ Client Remote IP Address (String / IPv4 / IPv6)             │
├─────────────────────────────────────────────────────────────┤
│ Player UUID (128-bit / UUID)                                │
├─────────────────────────────────────────────────────────────┤
│ Player Username (String)                                    │
├─────────────────────────────────────────────────────────────┤
│ Profile Properties Count (VarInt)                           │
│  ├─ Property Name (String)                                  │
│  ├─ Property Value (String)                                 │
│  └─ Optional Signature (String)                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Verification in Pumpkin

In `crates/pumpkin-core/src/net/proxy/vine.rs`:

This excerpt from `receive_vine_plugin_response` verifies the signature before reading the version, timestamp and challenge. Only then does Pumpkin parse the forwarded address and profile.

```rust
let expected_challenge = expected_challenge.ok_or(VineError::MissingChallenge)?;
let data = response.data.ok_or(VineError::NoData)?;
if data.len() < 64 + 1 + 8 + 16 {
    return Err(VineError::DataTooShort);
}

let (sig_bytes, mut payload) = data.split_at(64);
let mut sig_arr = [0u8; 64];
sig_arr.copy_from_slice(sig_bytes);
let signature = Signature::from_bytes(&sig_arr);
get_verifying_key(config)?
    .verify(payload, &signature)
    .map_err(|_| VineError::InvalidSignature)?;

let version = payload.get_var_int().map_err(|_| VineError::FailedReadForwardVersion)?;
if version.0 != VINE_FORWARDING_VERSION {
    return Err(VineError::UnsupportedForwardVersion(version.0, VINE_FORWARDING_VERSION));
}

let mut ts_bytes = [0u8; 8];
payload.read_exact(&mut ts_bytes).map_err(|_| VineError::DataTooShort)?;
let timestamp = u64::from_be_bytes(ts_bytes);
let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
let drift = (now as i64) - (timestamp as i64);
if drift.abs() > MAX_TIMESTAMP_DRIFT_SECS {
    return Err(VineError::TimestampExpired(drift, MAX_TIMESTAMP_DRIFT_SECS));
}

let mut challenge = [0u8; 16];
payload.read_exact(&mut challenge).map_err(|_| VineError::DataTooShort)?;
if challenge != expected_challenge {
    return Err(VineError::ChallengeMismatch);
}
```

---

## Configuration in `pumpkin.toml`

Configure Vine forwarding in `pumpkin.toml`:

```toml
[networking.proxy]
enabled = true

[networking.proxy.vine]
enabled = true
# 64-character hex-encoded Ed25519 public key of the Vine proxy
public_key = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

# Alternatively, if secret is supplied, the public key is derived automatically
secret = ""
```
