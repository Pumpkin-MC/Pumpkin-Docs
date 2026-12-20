# Aufgaben

Nach einer Minute erscheint eine Ankündigung. Die zweite Aufgabe schreibt alle fünf Minuten eine Logzeile und speichert selbst keine Daten.

<!-- @include: @/en_us/plugin-dev/zig/scheduling.md#example -->

Die Umrechnung geht von 20 Ticks pro Sekunde aus. Bei Überlastung dauert die Wartezeit länger. Bewahre das zurückgegebene `Task` auf, um `cancel()` aufzurufen. Für asynchrone Antworten gibt es [tasks.then](./async).

`.milliseconds(51)` ergibt zwei Ticks, bei 20 TPS also 100 ms. Während eine Wiederholung wartet, werden verpasste Aufrufe übersprungen. Berechne die Dauer anhand der verstrichenen Ticks.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/scheduling)
