# Escrevendo um Gerenciador de Evento

Gerenciadores de eventos são uma das funções principais dos plugins. Eles permitem que um plugin acesse o funcionamento interno do servidor e altere seu comportamento para realizar alguma outra ação. Como exemplo simples, vamos implementar um gerenciador para o `PlayerJoinEvent` e o `PlayerLeaveEvent`.

## Implementando um Evento

Gerenciadores de eventos individuais são apenas structs que implementam a trait `EventHandler<E>` (onde `E` é um evento específico, como `PlayerJoinEvent`).

### O que são eventos bloqueantes?

O sistema de eventos do Pumpkin diferencia dois tipos de eventos: bloqueantes e não bloqueantes. Cada um tem seus benefícios:

#### Eventos bloqueantes

```diff
Prós:
+ Podem modificar o evento (como editar a mensagem de entrada)
+ Podem cancelar o evento
+ Têm um sistema de prioridade
Contras:
- São executados em sequência
- Podem diminuir a performance do servidor se não forem bem implementados
```

#### Eventos não bloqueantes

```diff
Prós:
+ São executados simultaneamente
+ São executados depois de todos os eventos bloqueantes terminarem
+ Ainda podem ler o evento e reagir a ele (como enviar uma mensagem ao jogador)
Contras:
- Não podem modificar nem cancelar o evento
- Não têm sistema de prioridade
- Oferecem menos controle sobre o evento
```

### Escrevendo um gerenciador

Como nosso objetivo principal aqui é mudar a mensagem de boas-vindas que o jogador vê quando entra no servidor, vamos escolher o tipo de evento bloqueante com prioridade normal.

:::code-group

```rust [lib.rs]
// [!code ++:13]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};
use tracing::*;

struct MyJoinHandler;
impl EventHandler<PlayerJoinEvent> for MyJoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let _ = event.update(|join| join.join_message = TextComponent::text("Hello, world!"));
    }
}
```

:::

**Explicação**:

-   `struct MyJoinHandler;`: A struct para nosso gerenciador de evento.
-   `handle` é `async` e não retorna nada. O `EventRef` dá acesso ao evento em andamento: `get` o lê, `set` o substitui, e `update` o lê, aplica uma closure e o grava de volta.
-   Apenas um gerenciador bloqueante pode modificar o evento. Em um gerenciador não bloqueante, `set` e `update` retornam um `EventAccessError`. Vamos registrar este gerenciador como bloqueante, então a atualização é aplicada.

### Registrando o gerenciador

Agora que escrevemos o gerenciador de evento, precisamos informar ao plugin para usá-lo. Podemos fazer isso adicionando uma única linha no método `on_load`:

:::code-group

```rust [lib.rs]
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // ...
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}
```

:::

Agora, se compilarmos o plugin e entrarmos no servidor, devemos ver a mensagem "Hello, world!"!

## Adicionando um evento de saída

Como exercício para o leitor, tente adicionar um `PlayerLeaveEvent`.
