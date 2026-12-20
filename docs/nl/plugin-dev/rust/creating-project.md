# Een nieuw project aanmaken

Pumpkin-plugins gebruiken het [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html)-buildsysteem.

De volledige code van deze plugin is te vinden als [sjabloon op GitHub](https://github.com/BjornTheProgrammer/Hello-Pumpkin-Wasm).

## De toolchain installeren

Voordat we een plugin kunnen compileren, moet het target `wasm32-wasip3` geïnstalleerd zijn. Je installeert het target
met:

```bash
rustup target add wasm32-wasip3
```

## Een nieuwe crate initialiseren

Eerst moeten we een nieuwe projectmap aanmaken. Dat doe je door dit commando uit te voeren in de map die je hebt aangemaakt:

```bash
cargo new <project-name> --lib
```

Maak daarna een nieuwe map `.cargo` aan en voeg daarin een bestand `config.toml` toe met de volgende inhoud:

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

Je nieuwe mappenstructuur zou er nu zo uit moeten zien:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
├── Cargo.toml
└── Cargo.lock
```

## De crate configureren

Omdat Pumpkin-plugins tijdens runtime als dynamische bibliotheken worden geladen, moeten we Cargo vertellen dat deze crate als zodanig gebouwd moet worden.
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

Vervolgens voegen we enkele basisafhankelijkheden van [crates.io](https://crates.io) toe:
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
# Dit is de API-crate die het maken van plugins makkelijker maakt en de WIT-definities bevat
pumpkin-plugin-api = "0.3.0+26.4-26.70"
tracing = "0.1"
```

:::

Voor betere prestaties en kleinere bestanden raden we aan Link-Time Optimization (LTO) in te schakelen.
Houd er rekening mee dat dit de compilatietijd verlengt.
:::code-group

```toml [Cargo.toml]
[profile.release] // [!code ++:2]
lto = true
```

:::
<small>Schakelt LTO alleen in voor release-builds.</small>
