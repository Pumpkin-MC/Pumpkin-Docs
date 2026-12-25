# Query

Query プロトコルを使用すると、サーバーリストや監視システムなどの外部アプリケーションが Pumpkin にステータスの詳細を要求できます。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.query]
enabled = false
address = "0.0.0.0:25565"
```

:::

### 設定オプション

- **`enabled`**: GS4 Query リスナーを有効または無効にします (デフォルト: `false`)。
- **`address`**: Query リスナーをバインドするネットワークアドレスとポート (デフォルト: `"0.0.0.0:25565"`)。
