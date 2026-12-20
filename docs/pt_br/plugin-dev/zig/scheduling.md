# Agendamento

Após um minuto, o servidor envia um aviso. A segunda tarefa apenas registra uma linha a cada cinco minutos. Ela não salva dados.

<!-- @include: @/en_us/plugin-dev/zig/scheduling.md#example -->

O cálculo usa 20 ticks por segundo. Se o servidor ficar lento, a espera aumenta. Guarde a `Task` para chamar `cancel()` depois. Use [tasks.then](./async) para receber resultados assíncronos.

`.milliseconds(51)` equivale a dois ticks, ou 100 ms a 20 TPS. Uma tarefa periódica ignora as execuções perdidas enquanto aguarda. Calcule a duração pelos ticks decorridos.

[Guia completo em inglês](/plugin-dev/zig/scheduling)
