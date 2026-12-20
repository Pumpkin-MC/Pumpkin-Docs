# Comandos

`/hello` e `/hi` executam a mesma função. O primeiro elemento de `names` é o nome principal. Os demais são apelidos.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#example -->

O prefixo da permissão antes dos dois pontos deve coincidir com o nome do plugin. O padrão é `.allow`. Use `.default = .{ .op = .two }` para exigir nível de operador dois ou superior.

## E se o comando vier do console?

O console tem nome, mas não tem nível de experiência. Substitua `hello` pela versão abaixo.

<!-- @include: @/en_us/plugin-dev/zig/commands.md#sender -->

Digite `/hi` no jogo e compare o número com o nível acima da barra de experiência. Depois digite `hello` no console do servidor. Nesse caso, `asPlayer()` retorna `null` e o console recebe a mensagem de erro.

[Guia completo em inglês](/plugin-dev/zig/commands)
