# Migração da API v0.1 para a v0.2

Se o seu plugin só registra comandos, tente compilá-lo com o novo SDK. Chamadas como `player.hasPermission(...)` continuam funcionando. Para eventos, em geral basta alterar duas linhas por manipulador.

## Qual versão devo usar?

Use o SDK Zig `v0.3.0` com a API `pumpkin:plugin@0.2.0`. O Zig baixa [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automaticamente.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Use Zig 0.17.1, `wasm-tools`, [WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) e um servidor com WASI Preview 3. Procure `package pumpkin:plugin@0.2.0;` em `src/bindings/plugin.wit`. A versão `v0.2.1` do pacote Zig ainda usa a API v0.1. `metadata.version` identifica a versão do seu plugin. Compare também as revisões WIT do SDK e do servidor.

## Preciso alterar o `build.zig`?

Escolha uma versão compatível no [guia inicial](./quick-start). Se o SDK e o projeto estiverem no mesmo diretório pai, substitua a entrada em `.dependencies` no arquivo `build.zig.zon`.

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

Continue usando `pumpkin_api.addPlugin`, `pumpkin_api.target(b)` e `pumpkin.register`. O Zig compila para `wasm32-wasi`. O SDK converte as chamadas Preview 1 da biblioteca padrão para Preview 3. Remova qualquer etapa manual que adicione o adaptador Preview 2 e recompile o componente.

## Os eventos perderam o sufixo `_event`

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

Altere tanto o registro em `events` ou `pumpkin.on` quanto o tipo em `EventData`. Troque `.player_chat_event` por `.player_chat` e `PlayerJoinEventData` por `PlayerJoinEvent`. Confira os campos em `src/bindings/pumpkin/event.zig`.

## Qual evento recebe o comando digitado?

Se você lia `ev.command` ou alterava `ev.cancelled` em `.player_command_send_event`, use `.player_command_preprocess` no registro e no tipo do parâmetro. Se remover apenas `_event`, o plugin vai escutar outro evento.

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

Digite `/oldspawn` e depois `/oldspawn home` em um servidor de teste. Só o primeiro comando será cancelado. O texto chega sem a barra inicial habitual.

Para ocultar sugestões, remova nomes de `ev.commands` em `.player_command_send`. O servidor ignora acréscimos à lista. O jogador ainda pode digitar comandos ocultos. Verifique a permissão no próprio comando.

### Quando o servidor recebe as alterações?

Com o padrão `.blocking = true`, o SDK lê os dados e grava o registro inteiro assim que o manipulador retorna, mesmo sem alterações. Use `.blocking = false` para apenas registrar a atividade. Uma tarefa posterior já não pode cancelar o comando.

Se você cria eventos nos testes, inclua `target_world` em `.block_break`. Em `.player_interact`, confira `hand` e verifique se `clicked_face` tem valor antes de usá-lo.

## Três chamadas que mudaram

Remova o argumento do servidor em `CommandSender`. Para jogadores, `player.hasPermission(node)` continua igual.

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` agora retorna um booleano. `true` indica que o pacote entrou na fila de envio. O jogador ainda pode se desconectar antes de chegar ao destino. Use `_ =` para descartar o resultado.

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

Guarde a idade do mundo em um inteiro com sinal. Se o arquivo exige `u64`, trate os valores negativos antes da conversão.

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` → `pumpkin.msg.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

Use `pumpkin.msg.broadcast` para mensagens do sistema. `server.broadcastMessage(message, sender)` assume a propriedade dos dois componentes de texto. `net.Listener.broadcast` continua disponível para TCP. `item.copy` e `item.canStack` preservam os identificadores originais.

## Por que a mensagem de boas-vindas parou de chegar?

Se você guardar o jogador original com `ev.player.keep()`, o SDK usa outro handle para devolver o evento. Libere o handle guardado com `deinit()` após o uso. Os demais voltam para o Pumpkin. Para enviar uma mensagem mais tarde, busque o jogador pelo UUID. Ele pode ter saído.

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

Copie o texto que precisar guardar para memória própria. Com `.blocking = false`, as alterações são descartadas. Cancele mensagens de chat no manipulador bloqueante. Agende o trabalho demorado em uma [tarefa assíncrona](./async). Verifique novamente as permissões e o saldo antes de entregar uma recompensa.

### O que pode esperar até o próximo tick?

Ao entrar no servidor, o jogador recebe uma mensagem dizendo se tem permissão para usar `/gamemode`. Passe o UUID para a tarefa e inicie a consulta nela. Procure o jogador de novo antes de responder, pois ele pode ter saído.

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

Chame `scheduleCheck(ev.player)` ao entrar. Teste com e sem permissão e saia antes da resposta. Nesse caso, a busca retorna `null`. Se precisa impedir o evento atual, consulte `player.hasPermission` no próprio manipulador bloqueante.

Se aparecer `error.Consumed`, veja se passou a mesma operação a `tasks.then` e `wait()`. As cópias compartilham o resultado. A chamada `http.getAsync` exige `http.outbound` e começa quando você a associa à tarefa. Veja [chamadas assíncronas](./async).

## O plugin compila, mas o Pumpkin não o carrega

Revise os tipos de pacote Java e Bedrock e atualize comandos dinâmicos com `ctx.reloadCommandsForEveryone()`. Verifique o resultado do [registro de GameTest](./gametest). Preserve os nomes de arquivo, as chaves e o formato dos dados durante a migração.

Faça uma cópia do componente, da configuração e de `plugins/data/<plugin-name>/`. Teste em uma cópia do servidor e mantenha o nome do plugin.

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Procure importações como `pumpkin:plugin/event@0.2.0` e `wasi:cli/environment@0.3.0`. Se encontrar versões antigas, confira a dependência e o arquivo copiado para `plugins/`. Reinicie o servidor de teste, confira as permissões, altere uma mensagem e desconecte-se antes da resposta agendada. Verifique os dados após uma segunda reinicialização. Se precisar voltar, restaure servidor, plugin e dados juntos.
