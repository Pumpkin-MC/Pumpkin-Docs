# Spielerdaten

Zähle Besuche anhand der UUID. Melde dich nach einem sauberen Neustart mit demselben Konto an und prüfe, ob der Zähler weiterläuft.

<!-- @include: @/en_us/plugin-dev/zig/player-data.md#example -->

Im Datenordner entsteht `players/<uuid>.json`. Frage den Eintrag bei jedem Callback mit `profiles.player` neu ab, da er aus dem Cache verschwinden kann. Wenn Schreibfehler sofort sichtbar sein müssen, speichere ausdrücklich und prüfe das Ergebnis.

**`exists(key)` ist wahr, aber die Datei fehlt?** `get` legt den Standardwert im Cache ab. `save` vergleicht den Hash der kodierten Daten mit dem Ausgangswert. Ändere ein Feld und speichere erneut. Erst dann entsteht die Datei.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/player-data)
