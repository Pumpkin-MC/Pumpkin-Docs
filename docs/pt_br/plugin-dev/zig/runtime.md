<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# Como o plugin é executado

## Se o Pumpkin usa a Preview 3, por que precisamos de um adaptador para a Preview 1? {#adapter}

Imagine que você já tem código Zig que lê pontos de surgimento de um arquivo. Ao compilar para `wasm32-wasi`, a biblioteca padrão do Zig 0.17.1 pode solicitar `fd_read` de `wasi_snapshot_preview1`. O Pumpkin oferece acesso a arquivos aos plugins da API v0.2 pela WASI Preview 3. Escolher o alvo de compilação por si só não resolve essa importação.

Incluímos o adaptador no plugin para que você possa manter o código e instalar um único arquivo `.wasm`. Durante a compilação, `addPlugin` usa [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) para conectar as importações da Preview 1 a um pequeno módulo WAT. O código Zig localiza o recurso P3 associado ao descritor do arquivo e lê seu stream.

<ZigRuntime diagram="build" standard="Biblioteca padrão do Zig" direct="Leitura assíncrona" />

`fd_read` continua esperando a leitura terminar. Para que o Pumpkin processe outros eventos durante a leitura, inicie [`pumpkin.files.readAsync`](./files) com `tasks.then` em uma tarefa agendada. Esse caminho usa streams P3 diretamente. Chamadas do jogo como `player.hasPermission` usam as interfaces WIT do Pumpkin sem passar pelo adaptador.

### Quais interfaces o servidor vê?

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Confira o arquivo que enviou ao servidor. Dependendo das funções usadas, você verá importações como `pumpkin:plugin/…@0.2.0` e `wasi:…@0.3.0`. É normal encontrar `wasi_snapshot_preview1` em um módulo interno. Se a ferramenta não reconhecer o componente, confira se copiou a saída de `addPlugin` em `zig-out/`.

## Quando o callback é executado? {#task}

Quantos encantamentos o servidor conhece? Um tick depois de carregar o plugin, o Pumpkin executa a função agendada `inspect`. Ela pede a lista de IDs de encantamentos e registra `report` com `tasks.then`. A segunda função escreve no log a versão do Minecraft e o número de IDs. As duas estão no [exemplo](./async).

<ZigRuntime diagram="task" />

Se a lista estiver pronta quando `inspect` retornar, `report` pode rodar no mesmo tick. Caso contrário, o SDK usa `WAIT` para indicar quais handles observar. Quando a lista chega, o Pumpkin chama o SDK novamente. Ele restaura a memória temporária da tarefa e passa os IDs e a versão salva para `report`. As variáveis locais de `inspect` já perderam a validade.

## `.blocking` {#events}

Um jogador está minerando minério de diamante. No [handler de `.block_break`](./events), `ev.cancelled = true` mantém o bloco no lugar. Com `ev.should_drop = false` ele quebra sem soltar itens. Por padrão, o SDK grava todos os campos quando o handler retorna, mesmo que nada tenha mudado. Com `.blocking = false` ele pula essa etapa. No tick seguinte, `ev` já perdeu a validade e é tarde para impedir a quebra.

## `onUnload` {#unload}

O SDK registra comandos e eventos declarados antes de `onLoad`. Ao descarregar o plugin, executa primeiro `onUnload`. Depois libera os recursos HTTP e de rede, tenta salvar os dados e cancela as tarefas. Uma gravação agendada para o próximo tick pode nunca acontecer. Confira o erro de [`save(key)`](./player-data) diretamente.

Veja a implementação no código-fonte.

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
