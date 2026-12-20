# コマンド

`/hello` と `/hi` は同じ関数を呼び出します。`names` の先頭が正式名で、残りは別名です。

<!-- @include: @/en_us/plugin-dev/zig/commands.md#example -->

権限名のコロンより前はプラグイン名に合わせます。既定値は `.allow` です。`.default = .{ .op = .two }` でレベル 2 以上のオペレーターに限定できます。

## コンソールから実行するとどうなるか

コンソールにも名前はありますが、経験値レベルはありません。上の `hello` を次の関数に置き換えます。

<!-- @include: @/en_us/plugin-dev/zig/commands.md#sender -->

ゲーム内で `/hi` を実行し、経験値バーの上のレベルと比べてください。次にサーバーコンソールで `hello` を実行します。今度は `asPlayer()` が `null` を返すため、エラーメッセージが表示されます。

[英語の詳細ガイド](/plugin-dev/zig/commands)
