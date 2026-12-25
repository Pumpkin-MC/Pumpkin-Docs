<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# Wie ein Plugin läuft

## Warum braucht Pumpkin mit Preview 3 einen Preview-1-Adapter? {#adapter}

Du hast bereits Zig-Code, der Spawnpunkte aus einer Datei liest. Beim Kompilieren für `wasm32-wasi` kann die Standardbibliothek von Zig 0.17.1 `fd_read` aus `wasi_snapshot_preview1` anfordern. Pumpkin stellt Plugins der API v0.2 das Dateisystem über WASI Preview 3 bereit. Allein die Wahl des Ziels löst diesen Import nicht auf.

Damit du den Code behalten und eine einzige `.wasm`-Datei installieren kannst, haben wir den Adapter ins Plugin eingebaut. Beim Bauen verbindet `addPlugin` über [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) die Preview-1-Importe mit einem kleinen WAT-Modul. Der Zig-Code dahinter sucht die P3-Ressource zum Dateideskriptor und liest aus ihrem Stream.

<ZigRuntime diagram="build" standard="Zig-Standardbibliothek" direct="Asynchrones Lesen" />

`fd_read` wartet weiterhin auf das Ergebnis. Soll Pumpkin währenddessen andere Events bearbeiten, starte [`pumpkin.files.readAsync`](./files) mit `tasks.then` in einer geplanten Aufgabe. Dieser Weg nutzt P3-Streams direkt. Spielaufrufe wie `player.hasPermission` laufen über Pumpkins eigene WIT-Schnittstellen ohne den Adapter.

### Welche Schnittstellen sieht der Server?

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Prüfe die Datei im Plugin-Verzeichnis. Je nach Funktionsumfang erscheinen Importe wie `pumpkin:plugin/…@0.2.0` und `wasi:…@0.3.0`. Ein internes Modul darf `wasi_snapshot_preview1` enthalten. Erkennt das Werkzeug keine Komponente, prüfe, ob du die Ausgabe von `addPlugin` aus `zig-out/` kopiert hast.

## Wann läuft der Callback? {#task}

Wie viele Verzauberungen kennt der Server? Einen Tick nach dem Laden ruft Pumpkin die geplante Funktion `inspect` auf. Sie fragt die Liste der Verzauberungs-IDs ab und registriert mit `tasks.then` die Funktion `report`. Diese schreibt die Minecraft-Version und die Anzahl der IDs ins Log. Beide Funktionen findest du im [Beispiel](./async).

<ZigRuntime diagram="task" />

Liegt die Liste bei der Rückkehr aus `inspect` vor, kann `report` im selben Tick laufen. Andernfalls meldet das SDK mit `WAIT` die zu beobachtenden Handles. Sobald die Liste da ist, ruft Pumpkin das SDK erneut auf. Es aktiviert den temporären Speicher der Aufgabe und übergibt die IDs und die gespeicherte Version an `report`. Lokale Variablen von `inspect` sind schon ungültig.

## `.blocking` {#events}

Ein Spieler baut Diamanterz ab. Im [`.block_break`-Handler](./events) lässt `ev.cancelled = true` den Block stehen. Mit `ev.should_drop = false` verschwindet er, ohne Gegenstände fallen zu lassen. Standardmäßig schreibt das SDK nach dem Handler den ganzen Datensatz zurück, auch wenn sich nichts geändert hat. Mit `.blocking = false` entfällt dieser Schritt. Im nächsten Tick ist `ev` ungültig und der Abbau lässt sich nicht mehr verhindern.

## `onUnload` {#unload}

Deklarierte Befehle und Events sind vor `onLoad` registriert. Beim Entladen läuft zuerst `onUnload`. Dann schließt das SDK HTTP- und Netzwerkressourcen, speichert Änderungen und bricht Aufgaben ab. Eine für den nächsten Tick geplante Speicherung kann ausfallen. Prüfe Schreibfehler direkt mit [`save(key)`](./player-data).

Hier findest du die Implementierung.

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
