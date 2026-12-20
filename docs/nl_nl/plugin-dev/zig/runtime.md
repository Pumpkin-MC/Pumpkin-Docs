<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# Hoe een plugin draait

## Waarom een Preview 1-adapter als Pumpkin Preview 3 gebruikt? {#adapter}

Je hebt al Zig-code die spawnpunten uit een bestand leest. Bij het compileren voor `wasm32-wasi` kan de standaardbibliotheek van Zig 0.17.1 `fd_read` uit `wasi_snapshot_preview1` opvragen. Pumpkin biedt plugins met API v0.2 bestandstoegang via WASI Preview 3. Alleen het doelplatform kiezen lost die import niet op.

We hebben de adapter in de plugin opgenomen zodat je de code kunt behouden en één `.wasm`-bestand installeert. Tijdens het bouwen koppelt `addPlugin` met [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) de Preview 1-imports aan een kleine WAT-module. De Zig-code zoekt de P3-resource bij de bestandsdescriptor en leest uit de stream.

<ZigRuntime diagram="build" standard="Standaardbibliotheek van Zig" direct="Asynchroon lezen" />

`fd_read` wacht nog steeds op het resultaat. Wil je dat Pumpkin intussen andere events verwerkt, start dan [`pumpkin.files.readAsync`](./files) met `tasks.then` in een geplande taak. Die route gebruikt P3-streams rechtstreeks. Spelfuncties zoals `player.hasPermission` gebruiken de eigen WIT-interfaces van Pumpkin en slaan de adapter over.

### Welke interfaces ziet de server?

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Controleer het bestand dat je naar de server hebt gekopieerd. Afhankelijk van de gebruikte functies zie je `pumpkin:plugin/…@0.2.0` en `wasi:…@0.3.0`. Een interne module mag `wasi_snapshot_preview1` bevatten. Herkent het gereedschap geen component? Gebruik de uitvoer van `addPlugin` uit `zig-out/`.

## Wanneer draait de callback? {#task}

Hoeveel betoveringen kent de server? Eén tick na het laden roept Pumpkin de geplande functie `inspect` aan. Die vraagt de lijst met betoverings-ID’s op en registreert `report` via `tasks.then`. De tweede functie schrijft de Minecraft-versie en het aantal ID’s naar het log. Beide functies staan in het [voorbeeld](./async).

<ZigRuntime diagram="task" />

Is de lijst klaar zodra `inspect` terugkeert, dan kan `report` in dezelfde tick draaien. Anders geeft de SDK met `WAIT` aan welke handles Pumpkin moet volgen. Zodra de lijst binnen is, roept Pumpkin de SDK weer aan. Die herstelt het tijdelijke taakgeheugen en geeft de ID’s en de bewaarde versie door aan `report`. Lokale variabelen van `inspect` zijn dan ongeldig.

## `.blocking` {#events}

Een speler hakt diamanterts. Met `ev.cancelled = true` in de [`.block_break`-handler](./events) blijft het blok staan. Met `ev.should_drop = false` breekt het zonder voorwerpen te laten vallen. Standaard schrijft de SDK na de handler alle velden terug, ook als er niets veranderde. Met `.blocking = false` vervalt die stap. In de volgende tick is `ev` ongeldig en ben je te laat om het breken te voorkomen.

## `onUnload` {#unload}

De SDK registreert gedeclareerde opdrachten en events vóór `onLoad`. Bij het stoppen draait eerst `onUnload`. Daarna sluit de SDK HTTP- en netwerkbronnen, slaat wijzigingen op en annuleert taken. Een schrijftaak voor de volgende tick komt mogelijk nooit aan bod. Controleer fouten direct met [`save(key)`](./player-data).

Volg de aanroepen in de broncode.

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
