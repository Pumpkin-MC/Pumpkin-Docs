# Spelersgegevens

Tel bezoeken per UUID. Stop de server netjes, start hem opnieuw en meld je met hetzelfde account aan. De teller moet verder lopen.

<!-- @include: @/en_us/plugin-dev/zig/player-data.md#example -->

De gegevens staan in `players/<uuid>.json` in de datamap. Vraag de invoer bij elke callback opnieuw op met `profiles.player` omdat hij uit de cache kan verdwijnen. Sla expliciet op als je een schrijffout direct moet kunnen melden.

**`exists(key)` geeft true, maar het bestand ontbreekt?** `get` zet de standaardwaarde in de cache. `save` vergelijkt de hash van de gecodeerde waarde met de oorspronkelijke hash. Wijzig een veld en sla opnieuw op om het bestand aan te maken.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/player-data)
