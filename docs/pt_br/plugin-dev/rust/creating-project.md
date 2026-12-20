# Criando um Novo Projeto

Plugins Pumpkin utilizam o sistema de build [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html).

O código completo para este plugin pode ser encontrado como um [modelo no GitHub](https://github.com/BjornTheProgrammer/Hello-Pumpkin-Wasm).

## Instalando a toolchain

Antes de podermos compilar um plugin, precisamos ter o target `wasm32-wasip3` instalado. Você pode instalá-lo
executando:

```bash
rustup target add wasm32-wasip3
```

## Inicializando um novo crate

Primeiro, precisamos criar uma nova pasta para o projeto. Você pode fazer isso executando o seguinte comando na pasta que você criou:

```bash
cargo new <nome-do-projeto> --lib
```

Depois disso, vamos criar um novo diretório chamado `.cargo` e adicionar nele um arquivo `config.toml` com o seguinte
conteúdo:

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

No total, a estrutura da sua nova pasta deverá ficar assim:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
├── Cargo.toml
└── Cargo.lock
```

## Configurando o crate

Como os plugins Pumpkin são carregados em tempo de execução como bibliotecas dinâmicas, precisamos dizer ao Cargo para construir esse crate dessa forma.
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

Em seguida, precisamos adicionar algumas dependências básicas do [crates.io](https://crates.io):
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
# Este é o crate de API que facilita a criação de plugins e contém as definições WIT
pumpkin-plugin-api = "0.3.0+26.4-26.70"
tracing = "0.1"
```

:::

Para melhorar o desempenho e reduzir o tamanho dos arquivos, recomendamos habilitar a Otimização em Tempo de Link (LTO).  
Esteja ciente de que isso aumentará o tempo de compilação.
:::code-group

```toml [Cargo.toml]
[profile.release] // [!code ++:2]
lto = true
```

:::
<small>Habilita LTO apenas para builds release.</small>
