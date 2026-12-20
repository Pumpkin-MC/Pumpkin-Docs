# Início Rápido

Use bindings para `pumpkin:plugin@0.2.0` e um servidor com WASI Preview 3. O pacote Zig `v0.2.0` ainda usa a API v0.1. [Guia de migração](./migration).

Este guia ajudará você a começar a criar plugins para o servidor Pumpkin utilizando a linguagem de programação [Zig](https://ziglang.org/).

Os plugins em Zig para o Pumpkin são compilados em componentes WebAssembly (Wasm) utilizando os bindings oficiais [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig).

[Chamadas síncronas e assíncronas](./async) · [GameTest](./gametest)

---

## Pré-requisitos

Antes de iniciar, certifique-se de ter as seguintes ferramentas instaladas:

- **[Zig](https://ziglang.org/download/)**: Versão 0.17.1.
- **[`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)**: Disponível no seu `PATH` (usado pelo script de compilação para embutir os metadados WIT e gerar o componente WebAssembly).

---

## 1. Configurando o Projeto

Crie um novo diretório para o seu projeto de plugin:

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

Use o SDK Zig `v0.3.0` com a API `pumpkin:plugin@0.2.0`. O Zig baixa [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automaticamente.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Crie o arquivo `build.zig` na raiz do projeto:

```zig [build.zig]
const std = @import("std");
const pumpkin_api = @import("pumpkin_api_zig");

pub fn build(b: *std.Build) void {
    _ = pumpkin_api.addPlugin(b, b.dependency("pumpkin_api_zig", .{}), .{
        .name = "my-zig-plugin",
        .root_source_file = b.path("src/main.zig"),
    });
}
```

---

## 2. Escrevendo o Plugin

Crie o diretório `src` e adicione o seu código em `src/main.zig`:

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .authors = &.{"SeuNome"},
        .description = "Um exemplo de plugin em Zig.",
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        std.log.info("Olá do plugin em Zig!", .{});
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} entrou", .{ev.player.getName()});
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```

### Elementos Chave:
- **`std_options`**: Redireciona os logs padrão do Zig (`std.log`) para o sistema de logs do Pumpkin através de `pumpkin.logFn`.
- **`pub const metadata`**: Define os metadados do plugin (nome, versão, autores, descrição) exigidos pelo Pumpkin ao carregar o componente.
- **`pub const events`**: Registra handlers de eventos (como `.player_join`).
- **`pub fn onLoad`**: Ponto de entrada invocado quando o Pumpkin inicializa o plugin.
- **`pumpkin.register(MyPlugin)`**: Gera em tempo de compilação as exportações e pontos de entrada necessários para o componente WebAssembly.

> [!NOTE]
> Para enviar uma mensagem mais tarde, guarde `ev.player.getId()` e procure o jogador com `server.getPlayerByUuid(id)` dentro da tarefa. O servidor recebe o recurso de volta quando o manipulador devolve o evento. [Exemplo com temporizador](./migration).

---

## 3. Compilando o Plugin

Compile o seu plugin como um componente WebAssembly:

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
```

Isso gerará o arquivo `zig-out/my-zig-plugin.wasm` na raiz do seu projeto.

---

## 4. Executando o Plugin

1. Copie o arquivo `.wasm` gerado para a pasta `plugins/` do seu servidor Pumpkin:
   ```bash
   cp zig-out/my-zig-plugin.wasm /caminho/para/pumpkin/plugins/
   ```
2. Inicie ou reinicie o servidor Pumpkin:
   ```bash
   ./pumpkin
   ```
3. Verifique os logs do servidor para confirmar o carregamento:
   ```text
   [INFO] Olá do plugin em Zig!
   ```

[Como o plugin é executado](./runtime)
