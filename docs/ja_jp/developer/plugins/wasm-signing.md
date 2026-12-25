# WASM プラグインの署名と検証

Pumpkin は WebAssembly プラグイン向けの暗号学的署名およびライセンス検証システムを実装しています。これによりプラグインの完全性を保証し、作者の ID を認証し、検証済みまたはマーケットプレイスのプラグインを不正な改ざんから保護します。

署名サブシステムは [`crates/pumpkin/src/plugin/loader/wasm/wasm_host/signature.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/plugin/loader/wasm/wasm_host/signature.rs) に、カスタム WebAssembly セクションを使用する **W3C `wasmsign2`** 仕様に基づいて実装されています。

---

## なぜ WebAssembly プラグインに署名するのか？

- **改ざん防止**: コンパイル後のバイトコードに悪意のあるロジックが注入されていないことを保証します。
- **作者の ID**: プラグインが検証済みの開発者によってビルドおよびリリースされたことを認証します。
- **マーケットプレイスのライセンス**: 公式の [Pumpkin Marketplace](https://market.pumpkinmc.org) で配布されるプラグインのライセンスキーと権利を検証します。

---

## WASM バイナリのカスタムセクション

Pumpkin は署名と検証のメタデータを、2 つの標準的な WebAssembly カスタムセクションに直接埋め込みます:
- **`pumpkin.metadata`**: 開発者、公開、ライセンスのクレームを JSON 形式で格納します。
- **`wasm_signature`**: W3C `wasmsign2` 標準に準拠した暗号学的署名エンベロープを格納します。

### 1. `pumpkin.metadata` セクション
公開とライセンスのクレームを保持する JSON 文字列を含みます:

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

### 2. `wasm_signature` セクション
W3C `wasmsign2` のエンベロープ構造に従います:

```json
{
  "version": 1,
  "algorithm": "Ed25519",
  "public_key_hex": "4a7b...",
  "signature_hex": "8e1c..."
}
```

---

## 署名パイプライン

署名プロセスは、クリーンな WebAssembly バイトコードとメタデータのクレームを結合したものをハッシュ化して署名することで完全性を保証します:

### 署名アルゴリズムの手順
1. **サニタイズ（`strip_pumpkin_sections`）**: [`wasmparser`](https://docs.rs/wasmparser/) を使用して、既存の `pumpkin.metadata` または `wasm_signature` カスタムセクションを削除し、再帰を防ぎます。
2. **ペイロードの構築**:
   ```rust
   let mut sign_payload = Vec::new();
   sign_payload.extend_from_slice(&clean_wasm);
   sign_payload.extend_from_slice(&metadata_json);
   ```
3. **Ed25519 署名**: ペイロードは開発者の 32 バイト秘密鍵を使用して [`ed25519-dalek`](https://docs.rs/ed25519-dalek/) で署名されます。
4. **エンコード**: [`wasm-encoder`](https://docs.rs/wasm-encoder/) を使用して、クリーンなバイナリに `pumpkin.metadata` と `wasm_signature` カスタムセクションを追加します。

---

## 検証パイプライン

Pumpkin が起動して WebAssembly プラグインをロードすると、プラグインがインスタンス化される前に検証シーケンスが実行されます:

1. **カスタムセクションの抽出**: `WasmPluginLoader` がバイナリ内の `pumpkin.metadata` と `wasm_signature` をスキャンします。
2. **鍵の取得**:
   - プラグインがマーケットプレイス検証済みとしてマークされている場合、Pumpkin はマーケットプレイス公開鍵エンドポイント（`https://market.pumpkinmc.org/api/v1/rest/public-key`）に対して公開鍵を検証します。
   - 独立した開発者によって署名されている場合、鍵は `pumpkin.toml` で設定された信頼できる開発者鍵と照合されます。
3. **バイトコードの検証**:
   - Pumpkin はロードされたバイナリからカスタムセクションを削除して、元の `clean_wasm` を復元します。
   - ペイロード `(clean_wasm + metadata_json)` を再構築します。
   - `verifying_key.verify(&payload, &signature)` を使用して署名を検証します。
4. **ライセンスと完全性の検証**:
   - 検証が成功すると、Wasmtime はプラグインを安全にインスタンス化します。
   - 検証が失敗した場合、または署名が無効な場合、ロードはエラーで中止され、侵害されたコードを実行することを防ぎます。
