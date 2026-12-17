# Wasm 插件簽名與驗證

Pumpkin 透過數位簽名和授權條款驗證來核實 WebAssembly 插件的作者身分和檔案完整性，防止已驗證的插件和市場插件遭到篡改。

簽名子系統基於 **W3C `wasmsign2`** 規範，使用自訂 WebAssembly 節，在 [`crates/pumpkin-wasm-host/src/signature.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/signature.rs) 中實現。

---

## 為什麼要為 WebAssembly 插件簽名？

- **防篡改**：確保編譯後的位元組碼在編譯完成後沒有被注入惡意邏輯。
- **作者身分**：驗證插件確實由已驗證開發者建構和釋出。
- **市集授權**：驗證透過官方 [Pumpkin 市集](https://market.pumpkinmc.org) 分發的插件所對應的授權金鑰和使用權限。

---

## Wasm 二進位檔案中的自訂節

Pumpkin 將簽名和驗證後設資料直接嵌入兩個標準 WebAssembly 自訂節：

- **`pumpkin.metadata`**：以 JSON 格式儲存開發者、釋出和授權宣告。
- **`wasm_signature`**：儲存符合 W3C `wasmsign2` 標準的數位簽章封裝。

### 1. `pumpkin.metadata` 節

這個節存放一個 JSON 字串，記錄釋出資訊和授權條款宣告：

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

### 2. `wasm_signature` 節

遵循 W3C `wasmsign2` 簽章封裝結構：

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

## 簽名流程

簽名流程透過對乾淨的 WebAssembly 位元組碼和後設資料宣告的組合進行雜湊和簽名來保證完整性：

### 簽名演算法步驟

1. **清理（`strip_pumpkin_sections`）**：使用 [`wasmparser`](https://docs.rs/wasmparser/) 移除任何已存在的 `pumpkin.metadata` 或 `wasm_signature` 自訂節，避免遞迴。
2. **構造負載**：
   ```rust
   let clean_wasm = strip_pumpkin_sections(wasm_bytes)?;
   let meta_json = serde_json::to_vec(meta).map_err(|e| e.to_string())?;
   let mut sign_payload = Vec::new();
   sign_payload.extend_from_slice(&clean_wasm);
   sign_payload.extend_from_slice(&meta_json);
   ```
3. **Ed25519 簽名**：使用開發者的 32 位元組私鑰，透過 [`ed25519-dalek`](https://docs.rs/ed25519-dalek/) 對負載簽名。
4. **編碼**：使用 [`wasm-encoder`](https://docs.rs/wasm-encoder/) 將 `pumpkin.metadata` 和 `wasm_signature` 自訂節附加到乾淨的二進位檔案中。

---

## Pumpkin 0.3 的驗證流程

啟用 `verify_signatures` 後，Wasm 宿主使用可信的[市集公鑰](https://market.pumpkinmc.org/api/v1/rest/public-key)驗證簽名。簽章封裝中攜帶的公鑰必須與其匹配。驗證時使用清理後的元件位元組和緊隨其後的原始後設資料 JSON 位元組。

驗證失敗時載入器會記錄警告。插件管理器根據 `allow_unsigned` 及單個插件的覆蓋配置決定是否允許載入。簽名後設資料與 WIT 匯出的 `pumpkin:plugin/metadata@0.2.0` 是兩個獨立的概念。
