# Voorwerpen

Gebruik dit in een handler met een `player`. Herken het zwaard later aan de sleutel in `data`, ook als iemand de naam heeft veranderd.

<!-- @include: @/en_us/plugin-dev/zig/items.md#example -->

Het resultaat van `item.give` is het aantal voorwerpen waarvoor geen plaats was. Controleer dat bij een verkoop. De functie neemt de stapel over. Maak zo nodig vooraf een kopie met `item.copy`.

Geef tien voorwerpen als er maar drie bij passen. `give` verbruikt de stapel en geeft `7` terug. Lever alleen die zeven na of betaal dat deel terug. Bij onvoldoende voorraad neemt `take` niets weg.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/items)
