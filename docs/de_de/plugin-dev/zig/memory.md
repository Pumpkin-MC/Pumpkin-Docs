# Handles und Speicher

Speichere die UUID des ersten Spielers. Ist er bei `notify` bereits offline, endet der Aufruf ohne Nachricht.

<!-- @include: @/en_us/plugin-dev/zig/memory.md#example -->

Eine Kopie eines `Player` verlängert seine Lebensdauer nicht. Bei einem Slice kopierst du nur Adresse und Länge. Für dauerhaften Text verwende `pumpkin.abi.heap.dupe` und gib die Kopie später mit demselben Allocator frei.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/memory)
