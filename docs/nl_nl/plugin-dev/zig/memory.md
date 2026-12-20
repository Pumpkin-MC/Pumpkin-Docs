# Handles en geheugen

Bewaar de UUID van de eerste speler. Als de speler bij `notify` al weg is, stopt de functie zonder iets te sturen.

<!-- @include: @/en_us/plugin-dev/zig/memory.md#example -->

Een kopie van een `Player` verlengt de levensduur niet. Bij een slice kopieer je alleen het adres en de lengte. Bewaar tekst met `pumpkin.abi.heap.dupe` en geef de kopie later vrij met dezelfde allocator.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/memory)
