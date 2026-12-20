# Yeni bir proje oluşturma

Pumpkin eklentileri, [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) derleme sistemini kullanır.

Bu eklenti için tam kod, [GitHub'da bir şablon](https://github.com/BjornTheProgrammer/Hello-Pumpkin-Wasm) olarak bulunabilir.

## Toolchain'i kurma

Bir eklentiyi derleyebilmemiz için `wasm32-wasip3` hedefinin kurulu olması gerekir. Hedefi şu komutla kurabilirsiniz:

```bash
rustup target add wasm32-wasip3
```

## Yeni bir crate başlatma

Önce yeni bir proje klasörü oluşturmamız gerekiyor. Bunu, oluşturduğunuz klasörde şu komutu çalıştırarak yapabilirsiniz:

```bash
cargo new <project-name> --lib
```

Bunun ardından `.cargo` adlı yeni bir klasör oluşturup içine aşağıdaki içeriğe sahip bir `config.toml` dosyası ekleyeceğiz:

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

Sonuçta yeni klasör yapınız şöyle görünmelidir:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
├── Cargo.toml
└── Cargo.lock
```

## Crate'i yapılandırma

Pumpkin eklentileri çalışma zamanında dinamik kütüphaneler olarak yüklendiği için, Cargo'ya bu crate'i bu şekilde derlemesini söylememiz gerekir.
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

Sonra [crates.io](https://crates.io) üzerinden bazı temel bağımlılıklar eklememiz gerekiyor:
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
# Eklenti oluşturmayı kolaylaştıran ve WIT tanımlarını içeren API crate'i
pumpkin-plugin-api = "0.3.0+26.4-26.70"
tracing = "0.1"
```

:::

Daha iyi performans ve daha küçük dosya boyutları için Link-Time Optimization (LTO) etkinleştirmenizi öneririz.
Bunun derleme süresini artıracağını unutmayın.
:::code-group

```toml [Cargo.toml]
[profile.release] // [!code ++:2]
lto = true
```

:::
<small>LTO'yu yalnızca release derlemeleri için etkinleştirir.</small>
