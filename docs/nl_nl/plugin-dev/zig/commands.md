# Commando’s

`/hello` en `/hi` starten dezelfde handler. De eerste naam in `names` is de hoofdnaam. De rest zijn aliassen.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#example -->

Het deel vóór de dubbele punt in de permissie moet gelijk zijn aan de pluginnaam. Standaard geldt `.allow`. Met `.default = .{ .op = .two }` beperk je het commando tot operators van niveau twee of hoger.

## Wat gebeurt er in de console?

De console heeft een naam, maar geen ervaringsniveau. Vervang `hello` door deze versie.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#sender -->

Typ `/hi` in het spel en vergelijk het getal met je ervaringsniveau. Typ daarna `hello` in de serverconsole. Daar geeft `asPlayer()` de waarde `null` terug en zie je de foutmelding.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/commands)
