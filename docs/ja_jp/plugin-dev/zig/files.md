# ファイルと設定

初回起動時に `config.toml` ができます。`message` を変更し、`/welcome reload` を実行して入り直してください。

<!-- @include: @/en_us/plugin-dev/zig/files.md#example -->

`fs.read.data` と `fs.write.data` を許可します。既定ではオペレーターレベル 2 が必要です。TOML の構文エラー時は前の設定が残ります。再読み込み後は `config.value` から文字列を取り直してください。

`config.toml` の `[title]` で `stay = 20` に変更し、`/welcome reload` を実行して入り直します。20 TPS ではフェードを除いて1秒間表示されます。`stay = "20"` にすると型エラーになり、前の設定が残ります。確認後は引用符を外してください。

この例では `.add_missing = false` を指定しています。初回はファイルを作成します。再読み込み時は不足分にメモリ上で既定値を使います。SDK v0.3.0 で不足分の書き込みに失敗すると `config.value` の文字列が無効になることがあるためです。

[英語の詳細ガイド](/plugin-dev/zig/files)
