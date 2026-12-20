# Menu’s

`/shop` opent een venster met drie rijen. Klik op de diamant om een bericht te zien. Het voorbeeld schrijft geen geld af en geeft geen diamant.

<!-- @include: @/en_us/plugin-dev/zig/menus.md#example -->

Roep `menu.listen(ctx)` eenmaal aan in `onLoad`. Alle vakjes zijn standaard vergrendeld. Geef met `free` aan waar spelers voorwerpen mogen plaatsen en lees ze bij het sluiten uit in `on_close`.

In `on_close` kan `menu.isOpen(player)` al `false` zijn. Lees de inhoud met `menu.items(player)` voordat je een nieuw menu opent. Daarna krijg je de nieuwe inventaris.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/menus)
