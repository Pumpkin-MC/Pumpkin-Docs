# Escrevendo a Lógica Básica

## Base do Plugin

Mesmo em um plugin básico, há muita coisa acontecendo nos bastidores, então, para simplificar bastante o desenvolvimento de plugins, usaremos o crate `pumpkin-plugin-api` para criar um plugin básico vazio.

:::code-group

```rust:line-numbers [lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use tracing::*;

struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "Hello Plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Bjorn".into()],
            description: "A simple example plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(HelloPlugin);
```

:::

Isso criará um plugin vazio e implementará todos os métodos necessários para que ele seja carregado pelo Pumpkin.

`new` e `metadata` são funções comuns, enquanto `on_load` e `on_unload` são `async`. Isso permite que elas usem
`.await` em chamadas ao host, como o registro de um comando.

Agora podemos tentar compilar nosso plugin pela primeira vez. Para isso, execute o seguinte comando na pasta do seu projeto:

```bash
cargo build --release
```

Você não precisa compilar em modo release, mas isso reduz bastante o tamanho do plugin wasm e diminui o tempo de
inicialização.

Se tudo correr bem, você deverá ver uma mensagem como esta:

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

Agora você pode ir para a pasta `./target/wasm32-wasip3/release` (ou `./target/wasm32-wasip3/debug` se não usou `--release`) e localizar o binário do seu plugin. O nome do arquivo será parecido com o seguinte.

```
hello_pumpkin_wasm.wasm
```

::: info NOTA
Se você usou um nome de projeto diferente no arquivo `Cargo.toml`, procure o arquivo que contenha o nome do seu projeto.
:::

Você pode renomear este arquivo como quiser, mas deve manter a extensão do arquivo (`.wasm`) a mesma.

## Testando o Plugin

Agora que temos o binário do plugin, podemos testá-lo no servidor Pumpkin. Instalar um plugin é tão simples quanto colocar o binário do plugin que acabamos de construir na pasta `plugins/` do seu servidor Pumpkin!

Quando você iniciar o servidor e executar o comando `/plugins`, deverá ver uma saída como esta:

```text
Plugins (1):  Hello Plugin
```

## Métodos implementados no objeto `Context`

```rust
fn get_server(&self) -> Server
```

Retorna uma instância do servidor.

```rust
async fn register_command(&self, command: Command, permission: String)
```

Registra um novo gerenciador de comandos, com a permissão correspondente ao comando.

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

Registra um novo nó de permissão no servidor.

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

Registra um novo gerenciador de eventos com uma prioridade definida e se é bloqueante ou não, e retorna o id do gerenciador.
