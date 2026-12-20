# Ereignisse

Trage den Ereignisnamen in `events` ein und verwende denselben Namen für `EventData`. Hier kannst du zwei Änderungen getrennt testen.

<!-- @include: @/en_us/plugin-dev/zig/events.md#example -->

Eine Nachricht mit `spoiler` wird unterdrückt. Beim Abbauen verschwindet der Block, ohne etwas fallen zu lassen. Das SDK schreibt Änderungen nach dem Handler zurück. Mit `.blocking = false` kannst du Ereignisse nur beobachten.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/events)
