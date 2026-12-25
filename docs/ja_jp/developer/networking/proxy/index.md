# プロキシ転送概要

マルチサーバーの Minecraft ネットワークでは、プレイヤーはフロントエンドのリバースプロキシ（Velocity、BungeeCord、Vine など）を介して接続し、ロビーとサブサーバー間の接続をプレイヤーに再接続させることなくルーティングします。

バックエンドサーバーはプレイヤーではなくプロキシマシンから直接 TCP 接続を受け取るため、サーバーはプレイヤーの実際の **IP アドレス**、**UUID**、**ユーザー名**、**スキンのプロパティ** を通知される必要があります。

Pumpkin は [`crates/pumpkin/src/net/proxy/`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/net/proxy) で 3 つの主要なプロキシ転送プロトコルすべてをネイティブにサポートしています。

---

## プロキシ転送の問題

安全なプロキシ転送がない場合:
1. **IP の喪失**: 接続しているすべてのプレイヤーがプロキシのループバック IP または内部 IP で表示されます（IP BAN やジオロケーションが機能しなくなります）。
2. **UUID のなりすましとバイパス**: 悪意のあるユーザーが、任意の偽装したユーザー名やオペレーターの ID でバックエンドサーバーのポートに直接接続する可能性があります。

プロキシバイパスを防ぐため、Pumpkin はプロキシから送信された暗号学的シークレット、トークン、またはデジタル署名を検証します。

---

## サポートされているプロトコルの比較

| プロトコル | プロトコルトランスポート | セキュリティ / 暗号化 | リプレイ防御 | クレートモジュール |
| :--- | :--- | :--- | :--- | :--- |
| **[BungeeCord](/developer/networking/proxy/bungeecord)** | `SHandshake` のサーバーアドレス文字列 | プロファイルプロパティ内の任意のトークン（`bungeeguard-token`） | なし | `pumpkin::net::proxy::bungeecord` |
| **[Velocity](/developer/networking/proxy/velocity)** | ログインプラグインメッセージ（`velocity:player_info`） | 対称 HMAC-SHA256 署名 | なし | `pumpkin::net::proxy::velocity` |
| **[Vine](/developer/networking/proxy/vine)** | ログインプラグインメッセージ（`vine:player_info`） | 非対称 **Ed25519** デジタル署名 | 16 バイトのナンスチャレンジ + 30 秒のタイムスタンプウィンドウ | `pumpkin::net::proxy::vine` |

---

## ライフサイクルアーキテクチャ

1. **プレイヤー認証**: プレイヤーはプロキシ（BungeeCord、Velocity、Vine）に接続し、Mojang のセッションサーバーで認証します。
2. **バックエンド接続**: プロキシは TCP で Pumpkin に接続し、`SHandshake` を送信します。
3. **データ転送**:
   - **BungeeCord モード**: プロキシはプレイヤーのリモート IP、UUID、プロパティを `SHandshake` のホスト名文字列に直接注入します（ヌルバイト `\0` で区切られます）。
   - **モダンモード（Velocity / Vine）**: Pumpkin は専用チャネル（`velocity:player_info` または `vine:player_info`）で `CLoginPluginRequest` を送信します。プロキシは HMAC-SHA256（Velocity）または Ed25519（Vine）でプレイヤープロファイルに署名し、`SLoginPluginResponse` で応答します。
4. **検証とセッションの初期化**: Pumpkin は署名を検証し、実際の IP と GameProfile を `JavaClient` に結び付け、`CLoginSuccess` を送信します。

---

## プロキシドキュメント

- **[BungeeCord](/developer/networking/proxy/bungeecord)**: レガシーなホスト文字列注入と、任意の BungeeGuard トークン検証。
- **[Velocity のモダン転送](/developer/networking/proxy/velocity)**: Login 状態中の HMAC-SHA256 署名付きプレイヤー情報。
- **[Vine のモダン転送](/developer/networking/proxy/vine)**: Ed25519 署名とリプレイ攻撃防止を備えた次世代のプロキシ転送。
