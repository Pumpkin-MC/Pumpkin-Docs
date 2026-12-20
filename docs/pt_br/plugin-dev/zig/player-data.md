# Dados dos jogadores

Conte visitas por UUID. Encerre o servidor normalmente, reinicie e entre com a mesma conta. O contador deve continuar de onde parou.

<!-- @include: @/en_us/plugin-dev/zig/player-data.md#example -->

O arquivo fica em `players/<uuid>.json` na pasta de dados. Consulte `profiles.player` a cada chamada, pois a entrada pode sair do cache. Salve explicitamente se precisar informar erros de gravação na hora.

**`exists(key)` retorna true, mas o arquivo não existe?** `get` coloca o valor padrão no cache. `save` compara o hash dos dados codificados com o valor inicial. Altere um campo e salve de novo para criar o arquivo.

[Guia completo em inglês](/plugin-dev/zig/player-data)
