# Arquivos e configuração

Na primeira execução, o plugin cria `config.toml`. Altere `message`, execute `/welcome reload` e entre novamente.

<!-- @include: @/en_us/plugin-dev/zig/files.md#example -->

Conceda `fs.read.data` e `fs.write.data`. Por padrão, o comando exige nível de operador dois. Um erro de sintaxe no TOML preserva a configuração anterior. Após recarregar, leia as strings novamente em `config.value`.

Em `config.toml`, defina `stay = 20` na seção `[title]`. Execute `/welcome reload` e entre novamente. A 20 TPS, o título permanece por um segundo, além das transições. Com `stay = "20"`, o comando informa um erro de tipo e mantém a configuração anterior. Remova as aspas depois do teste.

Com `.add_missing = false`, o primeiro carregamento ainda cria o arquivo. Ao recarregar, os valores padrão ausentes ficam apenas na memória. Assim você evita que uma falha ao gravá-los no SDK v0.3.0 invalide as strings de `config.value`.

[Guia completo em inglês](/plugin-dev/zig/files)
