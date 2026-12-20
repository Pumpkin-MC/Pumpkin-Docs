# Ein neues Projekt erstellen

Pumpkin‑Plugins verwenden das Build‑System [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html).

Den kompletten Code dieses Plugins findest du als [Template auf GitHub](https://github.com/BjornTheProgrammer/Hello-Pumpkin-Wasm).

## Toolchain installieren

Bevor wir ein Plugin kompilieren können, muss das Target `wasm32-wasip3` installiert sein. Du installierst es mit:

```bash
rustup target add wasm32-wasip3
```

## Neue Crate initialisieren

Lege zuerst ein neues Projektverzeichnis an und führe darin aus:

```bash
cargo new <project-name> --lib
```

Anschließend erstellen wir ein neues Verzeichnis namens `.cargo` und legen darin eine Datei `config.toml` mit folgendem Inhalt an:

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

Insgesamt sollte die Ordnerstruktur nun so aussehen:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
├── Cargo.toml
└── Cargo.lock
```

## Crate konfigurieren

Da Pumpkin‑Plugins zur Laufzeit als dynamische Bibliotheken geladen werden, muss Cargo diese Crate entsprechend bauen.

:::code-group

```toml [Cargo.toml]
[package]
name = "hello-pumpkin-wasm"
version = "0.1.0"
edition = "2024"

[lib] // [!code ++:2]
crate-type = ["cdylib"]

[dependencies]
```

:::

Als Nächstes fügen wir Basis‑Abhängigkeiten von [crates.io](https://crates.io) hinzu:

:::code-group

```toml [Cargo.toml]
[package]
name = "hello-pumpkin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
// [!code ++:3]
# Dies ist die API-Crate, die das Erstellen von Plugins vereinfacht und die WIT-Definitionen enthält
pumpkin-plugin-api = "0.3.0+26.4-26.70"
tracing = "0.1"
```

:::

Für bessere Performance und kleinere Binaries empfehlen wir Link‑Time Optimization (LTO).
Beachte, dass dies die Kompilierzeit erhöht.

:::code-group

```toml [Cargo.toml]
[profile.release] // [!code ++:2]
lto = true
```

:::
<small>Aktiviert LTO nur für Release‑Builds.</small>
