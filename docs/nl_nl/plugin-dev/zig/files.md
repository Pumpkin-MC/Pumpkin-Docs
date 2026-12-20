# Bestanden en instellingen

Bij de eerste start ontstaat `config.toml`. Pas `message` aan, voer `/welcome reload` uit en meld je opnieuw aan.

<!-- @include: @/en_us/plugin-dev/zig/files.md#example -->

Geef de plugin `fs.read.data` en `fs.write.data`. Het commando vereist standaard operatorniveau twee. Ongeldige TOML laat de vorige instellingen intact. Lees tekst na het herladen opnieuw uit `config.value`.

Stel in `config.toml` onder `[title]` de waarde `stay = 20` in. Voer `/welcome reload` uit en meld je opnieuw aan. Bij 20 TPS blijft de titel één seconde staan, afgezien van de overgangen. Met `stay = "20"` krijg je een typefout. De vorige instellingen blijven actief. Verwijder de aanhalingstekens weer.

Met `.add_missing = false` wordt het bestand bij de eerste start nog steeds gemaakt. Bij het herladen gelden ontbrekende standaardwaarden alleen in het geheugen. Zo voorkom je dat een schrijffout in SDK v0.3.0 de tekst in `config.value` ongeldig maakt.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/files)
