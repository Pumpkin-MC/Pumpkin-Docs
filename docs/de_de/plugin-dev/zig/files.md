# Dateien und Konfiguration

Beim ersten Laden entsteht `config.toml`. Ändere `message`, führe `/welcome reload` aus und verbinde dich erneut.

<!-- @include: @/en_us/plugin-dev/zig/files.md#example -->

Erlaube `fs.read.data` und `fs.write.data`. Zum Neuladen ist standardmäßig Operatorstufe zwei erforderlich. Bei ungültigem TOML bleiben die alten Einstellungen erhalten. Lies Zeichenketten nach dem Neuladen erneut aus `config.value`.

Ändere in `config.toml` unter `[title]` den Wert auf `stay = 20`. Führe `/welcome reload` aus und tritt erneut bei. Bei 20 TPS bleibt der Titel eine Sekunde stehen, zuzüglich der Übergänge. Mit `stay = "20"` erhältst du einen Typfehler. Die bisherigen Einstellungen bleiben aktiv. Entferne die Anführungszeichen wieder.

Mit `.add_missing = false` entsteht die Datei beim ersten Start wie gewohnt. Beim Neuladen gelten fehlende Standardwerte nur im Speicher. So vermeidest du, dass ein fehlgeschlagener Schreibvorgang in SDK v0.3.0 die Zeichenketten in `config.value` ungültig macht.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/files)
