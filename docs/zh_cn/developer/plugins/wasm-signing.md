# Wasm 插件签名与验证

Pumpkin 通过数字签名和许可证验证来核实 WebAssembly 插件的作者身份和文件完整性，防止已验证的插件和市场插件遭到篡改。

签名子系统基于 **W3C `wasmsign2`** 规范，使用自定义 WebAssembly 节，在 [`crates/pumpkin-wasm-host/src/signature.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/signature.rs) 中实现。

---

## 为什么要为 WebAssembly 插件签名？

- **防篡改**：确保编译后的字节码在编译完成后没有被注入恶意逻辑。
- **作者身份**：验证插件确实由已验证开发者构建和发布。
- **市场许可证**：验证通过官方 [Pumpkin 市场](https://market.pumpkinmc.org) 分发的插件所对应的许可证密钥和使用权限。

---

## Wasm 二进制文件中的自定义节

Pumpkin 将签名和验证元数据直接嵌入两个标准 WebAssembly 自定义节：

- **`pumpkin.metadata`**：以 JSON 格式存储开发者、发布和许可证声明。
- **`wasm_signature`**：存储符合 W3C `wasmsign2` 标准的数字签名封装。

### 1. `pumpkin.metadata` 节

这个节存放一个 JSON 字符串，记录发布信息和许可证声明：

```json
{
  "marketplace_url": "https://market.pumpkinmc.org",
  "plugin_id": 1024,
  "plugin_name": "EconomyPlus",
  "version": "1.2.0",
  "dev_id": 42,
  "dev_name": "DevName",
  "is_paid": true,
  "user_id": 1001,
  "license_key": "XXXX-XXXX-XXXX-XXXX",
  "issued_at": "2026-09-14T05:00:00Z"
}
```

### 2. `wasm_signature` 节

遵循 W3C `wasmsign2` 签名封装结构：

```json
{
  "version": 1,
  "algorithm": "Ed25519",
  "public_key_hex": "4a7b...",
  "signature_hex": "8e1c...",
  "metadata_signature_hex": "175a..."
}
```

---

## 签名流程

签名流程通过对干净的 WebAssembly 字节码和元数据声明的组合进行哈希和签名来保证完整性：

### 签名算法步骤

1. **清理（`strip_pumpkin_sections`）**：使用 [`wasmparser`](https://docs.rs/wasmparser/) 移除任何已存在的 `pumpkin.metadata` 或 `wasm_signature` 自定义节，避免递归。
2. **构造负载**：
   ```rust
   let clean_wasm = strip_pumpkin_sections(wasm_bytes)?;
   let meta_json = serde_json::to_vec(meta).map_err(|e| e.to_string())?;
   let mut sign_payload = Vec::new();
   sign_payload.extend_from_slice(&clean_wasm);
   sign_payload.extend_from_slice(&meta_json);
   ```
3. **Ed25519 签名**：使用开发者的 32 字节私钥，通过 [`ed25519-dalek`](https://docs.rs/ed25519-dalek/) 对负载签名。
4. **编码**：使用 [`wasm-encoder`](https://docs.rs/wasm-encoder/) 将 `pumpkin.metadata` 和 `wasm_signature` 自定义节附加到干净的二进制文件中。

---

## Pumpkin 0.3 的验证流程

启用 `verify_signatures` 后，Wasm 宿主使用可信的[市场公钥](https://market.pumpkinmc.org/api/v1/rest/public-key)验证签名。签名封装中携带的公钥必须与其匹配。验证时使用清理后的组件字节和紧随其后的原始元数据 JSON 字节。

验证失败时加载器会记录警告。插件管理器根据 `allow_unsigned` 及单个插件的覆盖配置决定是否允许加载。签名元数据与 WIT 导出的 `pumpkin:plugin/metadata@0.2.0` 是两个独立的概念。
