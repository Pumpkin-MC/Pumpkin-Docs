# ハンドルとメモリ

最初のプレイヤーの UUID を保存します。`notify` の時点ですでに退出していれば何も送らずに終了します。

<!-- @include: @/en_us/plugin-dev/zig/memory.md#example -->

`Player` をコピーしても有効期間は延びません。スライスのコピーではアドレスと長さしか残りません。文字列は `pumpkin.abi.heap.dupe` で複製し、同じアロケーターで解放してください。

[英語の詳細ガイド](/plugin-dev/zig/memory)
