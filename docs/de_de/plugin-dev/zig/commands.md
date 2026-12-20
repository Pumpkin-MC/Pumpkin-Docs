# Befehle

`/hello` und `/hi` rufen denselben Handler auf. Der erste Eintrag in `names` bestimmt den Namen, die weiteren sind Aliasse.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#example -->

Der Teil vor dem Doppelpunkt im Berechtigungsknoten muss dem Plugin-Namen entsprechen. Standard ist `.allow`. Mit `.default = .{ .op = .two }` beschränkst du den Befehl auf Operatoren ab Stufe zwei.

## Was passiert in der Konsole?

Die Konsole hat einen Namen, aber kein Erfahrungslevel. Ersetze `hello` durch diese Variante.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#sender -->

Probiere `/hi` im Spiel und vergleiche die Zahl mit deinem Erfahrungslevel. Gib anschließend `hello` in der Serverkonsole ein. Dort liefert `asPlayer()` den Wert `null` und die Konsole erhält die Fehlermeldung.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/commands)
