# Vine 现代转发

**Vine** 是用 Rust 编写的高性能 Minecraft 代理，采用多线程设计以降低延迟。它通过 **Ed25519 非对称签名**和**重放攻击防护**来保护转发的玩家数据。

Pumpkin 在 [`crates/pumpkin-core/src/net/proxy/vine.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/proxy/vine.rs) 中原生支持 Vine 转发。

---

## 为什么使用 Vine 转发？

尽管 Velocity 的 HMAC-SHA256 转发相比旧版 BungeeCord 有所改进，但它依赖于**对称共享密钥**。如果网络中的一台后端服务器遭到入侵，攻击者就会获得共享密钥，并能在整个服务器集群中伪造经过身份验证的玩家登录。

Vine 通过以下方式解决此问题：
1. **非对称公钥加密（Ed25519）**：代理使用其私钥为玩家数据签名。后端服务器只存储代理的**公钥**（`public_key`）。即使一台后端服务器遭到入侵，攻击者也无法向其他服务器伪造身份。
2. **重放攻击防护（16 字节随机数挑战）**：Pumpkin 为每个连接生成一个加密安全的随机 16 字节 nonce。代理必须对此 nonce 签名并将其返回，因此无法重放捕获的登录数据包。
3. **时间戳偏差窗口**：传输的 Unix 时间戳必须在后端系统时钟的 ±30 秒范围内（`MAX_TIMESTAMP_DRIFT_SECS = 30`）。

---

## 握手序列

1. **连接**：玩家连接 Vine 并进行身份验证。Vine 打开与 Pumpkin 的后端连接，并发送 `SHandShake` 和 `SLoginStart`。
2. **挑战查询**：Pumpkin 生成一个加密安全的随机 16 字节 nonce，并在 `vine:player_info` 通道上发送 `CLoginPluginRequest`。
3. **非对称签名**：Vine 序列化版本、时间戳、返回的 16 字节 nonce、客户端 IP 地址和玩家 GameProfile，然后使用其 Ed25519 私钥为此字节流签名。
4. **三重验证**：Vine 以 `SLoginPluginResponse` 回复。Pumpkin 验证：
   - **时钟偏差**：嵌入的时间戳在 UTC 时间的 ±30 秒范围内。
   - **随机数检查**：签名的 nonce 与第 2 步生成的 16 字节挑战完全匹配。
   - **Ed25519 签名**：签名根据配置的 `public_key` 通过加密验证。
5. **会话成功**：如果三项检查全部通过，Pumpkin 应用经过验证的身份并发出 `CLoginSuccess`。

---

## 线路负载结构

`SLoginPluginResponse` 的数据布局：

```text
┌─────────────────────────────────────────────────────────────┐
│ 64 字节 Ed25519 数字签名                                    │
├─────────────────────────────────────────────────────────────┤
│ 转发协议版本（VarInt：1）                                   │
├─────────────────────────────────────────────────────────────┤
│ Unix 时间戳，单位为秒（u64）                                │
├─────────────────────────────────────────────────────────────┤
│ 16 字节挑战 nonce                                           │
├─────────────────────────────────────────────────────────────┤
│ 客户端远程 IP 地址（String / IPv4 / IPv6）                  │
├─────────────────────────────────────────────────────────────┤
│ 玩家 UUID（128 位 / UUID）                                  │
├─────────────────────────────────────────────────────────────┤
│ 玩家用户名（String）                                        │
├─────────────────────────────────────────────────────────────┤
│ 档案属性数量（VarInt）                                      │
│  ├─ 属性名称（String）                                      │
│  ├─ 属性值（String）                                        │
│  └─ 可选签名（String）                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 在 Pumpkin 中验证

位于 `crates/pumpkin-core/src/net/proxy/vine.rs`：

此片段摘自 `receive_vine_plugin_response`。先验证签名，再读取并检查版本、时间戳和挑战值，最后才解析转发的地址和玩家档案。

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

## 在 `pumpkin.toml` 中配置

在 `pumpkin.toml` 中配置 Vine 转发：

```toml
[networking.proxy]
enabled = true

[networking.proxy.vine]
enabled = true
# Vine 代理的 64 字符十六进制编码 Ed25519 公钥
public_key = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

# 或者，如果提供了 secret，则会自动派生公钥
secret = ""
```
