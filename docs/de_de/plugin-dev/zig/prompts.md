# Fragen im Chat

Gib nach `/quantity` erst `0` und dann `12` ein. Die erste Antwort wiederholt die Frage, die zweite wird akzeptiert.

<!-- @include: @/en_us/plugin-dev/zig/prompts.md#example -->

Nach 30 Sekunden endet die Sitzung. Spieler können vorher mit `cancel` abbrechen. Der von `prompt.listen` registrierte Handler muss den Chat blockieren können, damit Antworten privat bleiben.

Antworte nach 29 von 30 Sekunden mit einer ungültigen Zahl. Nach `retry` bleibt etwa eine Sekunde. Für eine neue Frist stellst du im Handler eine neue Frage und gibst `prompt.done()` zurück.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/prompts)
