# Menüs

`/shop` öffnet ein Fenster mit drei Reihen. Ein Klick auf den Diamanten zeigt nur eine Nachricht. Der Beispielshop bucht nichts ab und gibt keinen Gegenstand aus.

<!-- @include: @/en_us/plugin-dev/zig/menus.md#example -->

Rufe einmal in `onLoad` die Funktion `menu.listen(ctx)` auf. Alle Plätze sind zunächst gesperrt. Mit `free` erlaubst du das Ablegen von Gegenständen. Lies sie beim Schließen in `on_close` aus.

In `on_close` kann `menu.isOpen(player)` bereits `false` liefern. Lies die alten Plätze über `menu.items(player)` aus, bevor du das nächste Menü öffnest. Sonst erhältst du dessen Inventar.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/menus)
