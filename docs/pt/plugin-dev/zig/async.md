# Chamadas síncronas e assíncronas

Para tomar uma decisão imediata, use `player.hasPermission(node)`. Importações WIT assíncronas também oferecem um método com o sufixo `Async`. Funções síncronas como `player.getId()` só têm a forma direta.

## Inicie chamadas independentes juntas

O jogador pode usar `/time` ou `/weather`? As permissões são independentes. Inicie as duas consultas antes de aguardar os resultados.

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

As duas chamadas começam imediatamente. `ready()` consulta o estado e `wait()` aguarda e consome o resultado. Cópias compartilham a mesma operação. Trate `error.Cancelled` e `error.Consumed` e verifique também `.ok` e `.err` em resultados WIT. `cancel()` não desfaz efeitos já aplicados. Mantenha os recursos emprestados válidos até o fim. Argumentos marcados com **Consumes** são transferidos no início.

## Devolva o controle ao Pumpkin

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const tasks = pumpkin.tasks;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "inspect-enchantments",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    _ = tasks.after(.fromTicks(1), inspect, {});
}

fn inspect(server: pumpkin.Server) void {
    tasks.then(server.getAllEnchantmentIdsAsync(), report, server.getMinecraftVersion());
}

fn report(ids: []const []const u8, version: []const u8) void {
    std.log.info("Minecraft {s} has {d} enchantments", .{ version, ids.len });
}

comptime {
    pumpkin.register(@This());
}
```

Use `tasks.then` apenas em uma tarefa agendada ou em sua continuação. O manipulador recebe o resultado e os dados fornecidos. Em um evento, passe o UUID a `tasks.after` e inicie a operação dentro da tarefa. A memória da tarefa permanece válida durante a espera. Evite ponteiros para variáveis locais. Tarefas periódicas pulam ticks enquanto a execução anterior estiver pendente. Ao cancelar uma tarefa suspensa, o SDK a reativa para liberar os recursos. O handle do servidor é emprestado apenas durante essa execução. Não chame `deinit()` nele.

## HTTP e arquivos

Adicione `.permissions = &.{"http.outbound"}` aos metadados e agende `fetch` no lugar de `inspect`. O Pumpkin gerencia o TLS.

```zig
fn fetch(_: pumpkin.Server) void {
    const request = pumpkin.http.getAsync("https://example.com/", .{ .max_body = 65536 });
    tasks.then(request, received, {});
}

fn received(result: pumpkin.http.AsyncResult, _: void) void {
    const response = result catch |err| {
        std.log.err("GET failed with {t}", .{err});
        return;
    };
    if (!response.ok()) {
        std.log.warn("Unexpected HTTP status {t}", .{response.status});
        return;
    }
    std.log.info("Received {d} bytes", .{response.body.len});
}
```

Verifique falhas de transporte e o status HTTP separadamente. `max_body` limita o tamanho. Use `pumpkin.files.readAsync(path, limit)` com `fs.read.data` ou `writeAsync(path, bytes)` com `fs.write.data`. Os resultados são `pumpkin.files.Error![]const u8` e `pumpkin.files.Error!void`. Essas operações começam em `tasks.then`. Mesmo com dados inválidos, o manipulador só é chamado depois que `tasks.then` retorna. A escrita trunca o arquivo. Leia somente depois que a escrita terminar com sucesso.

[Quando o callback pode rodar no mesmo tick?](./runtime#task)
