# Gegenstände

Füge das Beispiel in einen Handler mit `player` ein. Erkenne das Schwert später am Schlüssel in `data`, auch wenn sein Name geändert wurde.

<!-- @include: @/en_us/plugin-dev/zig/items.md#example -->

Der Rückgabewert von `item.give` zählt die Gegenstände, die keinen Platz fanden. Prüfe ihn bei einem Kauf. Die Funktion übernimmt den Stapel. Erstelle bei Bedarf vorher mit `item.copy` eine Kopie.

Gib zehn Gegenstände, wenn nur drei Platz haben. `give` verbraucht den Stapel und liefert `7`. Liefere nur diese sieben nach oder erstatte ihren Preis. `take` entnimmt bei zu geringem Bestand gar nichts.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/items)
