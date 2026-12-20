# ネットワーク

URL はサーバーの状態を JSON で返す HTTP サービスに置き換えてください。ゲームのポートでは HTTP を受け付けません。ここでは `cmd = pumpkin.cmd` と `msg = pumpkin.msg` を使います。

<!-- @include: @/en_us/plugin-dev/zig/networking.md#example -->

HTTP 200 でもゲームサーバーが停止している場合があります。`{"online":true,"players":0}` なら稼働中で参加者が0人、`{"online":false}` なら停止中です。`res.ok()` が確認するのは HTTP ステータスだけです。

同期 HTTPS には `network.dns`、`network.tcp.connect` と証明書用の `fs.read.data` が必要です。後で応答を受け取れるなら `http.outbound` を許可し [http.getAsync](./async) を使います。TLS は Pumpkin が処理します。

[英語の詳細ガイド](/plugin-dev/zig/networking)
