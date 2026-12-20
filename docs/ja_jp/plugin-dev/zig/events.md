# イベント

`events` で登録したイベント名を `EventData` にも指定します。次の例ではチャットとブロック破壊を別々に試せます。

<!-- @include: @/en_us/plugin-dev/zig/events.md#example -->

`spoiler` を含むメッセージは送信されません。壊したブロックはアイテムを落としません。変更はハンドラーが戻るときに反映されます。記録だけなら `.blocking = false` を使えます。

[英語の詳細ガイド](/plugin-dev/zig/events)
