# メニュー

`/shop` で 3 行の画面が開きます。中央のダイヤモンドをクリックするとメッセージが出ます。例では決済もアイテムの付与も行いません。

<!-- @include: @/en_us/plugin-dev/zig/menus.md#example -->

`onLoad` で一度だけ `menu.listen(ctx)` を呼びます。初期状態では全スロットがロックされています。預け入れ可能な場所を `free` で指定し、閉じる際に `on_close` で中身を読みます。

`on_close` では `menu.isOpen(player)` がすでに `false` でも `menu.items(player)` で中身を読めます。次のメニューを開くと新しい方が返るので、先にスロットを保存してください。

[英語の詳細ガイド](/plugin-dev/zig/menus)
