# LAN ブロードキャスト

Pumpkin はローカルネットワーク上でサーバーのアナウンスをブロードキャストできるため、LAN クライアントはサーバーを簡単に検出して参加できます。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.lan_broadcast]
enabled = false
# motd = "My Custom LAN Server"
# port = 25565
```

:::

### 設定オプション

- **`enabled`**: ローカルネットワーク上でサーバーの存在をブロードキャストすることを有効または無効にします (デフォルト: `false`)。
- **`motd`**: (任意) LAN クライアントの検出に表示されるカスタムの 1 行 Message of the Day。省略した場合は、改行を除いたサーバーの Java MOTD がデフォルトになります。
- **`port`**: (任意) LAN ブロードキャストで通知されるポート。ポートフォワーディングや、Docker などのコンテナ環境で予測可能なポートを使用する場合に便利です。
