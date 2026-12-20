import { defineConfig } from "vitepress";

export const ptBR = defineConfig({
    lang: "pt-BR",
    description: "Um software de servidor Minecraft de alta performance escrito em Rust",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "Pesquisar", buttonAriaLabel: "Pesquisar" },
                    modal: {
                        displayDetails: "Mostrar lista detalhada",
                        resetButtonTitle: "Limpar pesquisa",
                        backButtonTitle: "Fechar pesquisa",
                        noResultsText: "Nenhum resultado para",
                        footer: {
                            selectText: "para selecionar",
                            selectKeyAriaLabel: "enter",
                            navigateText: "para navegar",
                            navigateUpKeyAriaLabel: "seta para cima",
                            navigateDownKeyAriaLabel: "seta para baixo",
                            closeText: "para fechar",
                            closeKeyAriaLabel: "esc"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "Benchmarks",
                link: "/pt_br/about/benchmarks",
            },
            {
                text: "Administração",
                link: "/pt_br/admin/introduction",
            },
            {
                text: "Contribuidores",
                link: "/pt_br/developer/introduction",
            },
            {
                text: "Plugins",
                link: "/pt_br/plugin-dev/introduction",
            },
            {
                text: "Site",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "Sobre",
                items: [
                    { text: "Benchmarks", link: "/pt_br/about/benchmarks" },
                    { text: "Ajudar e Doar", link: "/pt_br/about/helping" },
                ],
            },
            {
                text: "Administração",
                collapsed: false,
                items: [
                    { text: "Visão Geral", link: "/pt_br/admin/introduction" },
                    { text: "Migrando do Bukkit", link: "/pt_br/admin/migrating-from-bukkit" },
                    { text: "Startup & World Conversion", link: "/pt_br/admin/startup-options" },
                    { text: "Server Hosters Guide", link: "/pt_br/admin/server-hosters" },
                    { text: "systemd Service", link: "/pt_br/admin/systemd-service" },
                    { text: "Vine Behind nginx", link: "/pt_br/admin/vine-behind-nginx" },
                    { text: "Server Data Files", link: "/pt_br/admin/data-files" },
                    {
                        text: "Configuração",
                        collapsed: true,
                        items: [
                            { text: "Introdução", link: "/pt_br/config/introduction" },
                            { text: "Básico", link: "/pt_br/config/basic" },
                            { text: "Java Edition", link: "/pt_br/config/java" },
                            { text: "Mundo", link: "/pt_br/config/world" },
                            { text: "Chat e Anti-Spam", link: "/pt_br/config/chat" },
                            { text: "Comandos", link: "/pt_br/config/commands" },
                            { text: "Bedrock e NetherNet", link: "/pt_br/config/bedrock" },
                            { text: "Proxy", link: "/pt_br/config/proxy" },
                            { text: "Autenticação", link: "/pt_br/config/authentication" },
                            { text: "Limitador de Pacotes", link: "/pt_br/config/packet-limiter" },
                            { text: "Compressão", link: "/pt_br/config/compression" },
                            { text: "Pacote de Recursos", link: "/pt_br/config/resource-pack" },
                            { text: "Plugins", link: "/pt_br/config/plugins" },
                            { text: "Links do Servidor", link: "/pt_br/config/server-links" },
                            { text: "Dados do Jogador", link: "/pt_br/config/player-data" },
                            { text: "Update Checker", link: "/pt_br/config/update-checker" },
                            { text: "Registros (Logging)", link: "/pt_br/config/logging" },
                            { text: "Query", link: "/pt_br/config/query" },
                            { text: "Management (MSMP)", link: "/pt_br/config/management" },
                            { text: "PVP", link: "/pt_br/config/pvp" },
                            { text: "Transmissão LAN", link: "/pt_br/config/lan-broadcast" },
                            { text: "Telemetry", link: "/pt_br/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "Contribuidores",
                items: [
                    { text: "Introdução", link: "/pt_br/developer/introduction" },
                    { text: "Guia de Contribuição", link: "/pt_br/developer/contributing" },
                    { text: "Arquitetura", link: "/pt_br/developer/architecture" },
                    { text: "Extrator de Dados", link: "/pt_br/developer/extractor" },
                    { text: "Geração de Código", link: "/pt_br/developer/codegen" },
                    { text: "Portando Versões", link: "/pt_br/developer/porting-versions" },
                    {
                        text: "Rede",
                        collapsed: true,
                        items: [
                            {
                                text: "Introdução",
                                link: "/pt_br/developer/networking/",
                            },
                            {
                                text: "Metadados e Dados Sincronizados",
                                link: "/pt_br/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Visão Geral",
                                        link: "/pt_br/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Adicionando um Pacote",
                                        link: "/pt_br/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Autenticação",
                                        link: "/pt_br/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Visão Geral",
                                        link: "/pt_br/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Adicionando um Pacote",
                                        link: "/pt_br/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Autenticação",
                                        link: "/pt_br/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/pt_br/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Encaminhamento de Proxy",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Visão Geral",
                                        link: "/pt_br/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/pt_br/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/pt_br/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/pt_br/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/pt_br/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "Blocos",
                        collapsed: true,
                        items: [
                            { text: "Visão Geral", link: "/pt_br/developer/blocks/" },
                            { text: "Adicionando um Bloco", link: "/pt_br/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Itens",
                        collapsed: true,
                        items: [
                            { text: "Visão Geral", link: "/pt_br/developer/items/" },
                            { text: "Adicionando um Item", link: "/pt_br/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Entidades",
                        collapsed: true,
                        items: [
                            { text: "Visão Geral e Hierarquia", link: "/pt_br/developer/entities/" },
                            { text: "Spawning e Rastreamento", link: "/pt_br/developer/entities/spawning-and-tracking" },
                            { text: "IA e Objetivos de Mobs", link: "/pt_br/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Comandos",
                        collapsed: true,
                        items: [
                            { text: "Visão Geral e Despachante", link: "/pt_br/developer/commands/" },
                            { text: "Adicionando um Comando", link: "/pt_br/developer/commands/adding-commands" },
                            { text: "Argumentos e Sugestões", link: "/pt_br/developer/commands/arguments-and-suggestions" },
                            { text: "Execução e Contexto", link: "/pt_br/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Motor de Plugins",
                        collapsed: true,
                        items: [
                            { text: "Visão Geral", link: "/pt_br/developer/plugins/" },
                            { text: "Adicionando um Carregador de Plugins", link: "/pt_br/developer/plugins/loaders" },
                            { text: "Assinatura e Verificação WASM", link: "/pt_br/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "Motor do Mundo", link: "/pt_br/developer/world" },
                    { text: "Desenvolvimento Mobile", link: "/pt_br/developer/mobile" },
                ],
            },
            {
                text: "Desenvolvimento de Plugins",
                items: [
                    {
                        text: "Introdução",
                        link: "/pt_br/plugin-dev/introduction",
                    },
                    {
                        text: "Migrando do Bukkit",
                        collapsed: true,
                        items: [
                            {
                                text: "Visão Geral",
                                link: "/pt_br/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Comandos",
                                link: "/pt_br/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Eventos",
                                link: "/pt_br/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Inventários e GUIs",
                                link: "/pt_br/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Configuração e Dados",
                                link: "/pt_br/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Criando o Projeto",
                                link: "/pt_br/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Lógica Básica",
                                link: "/pt_br/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Eventos",
                                link: "/pt_br/plugin-dev/rust/events",
                            },
                            {
                                text: "Comandos",
                                items: [
                                    {
                                        text: "Primeiro Comando",
                                        link: "/pt_br/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Pedra, Papel e Tesoura",
                                        link: "/pt_br/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Scheduling Tasks",
                                link: "/pt_br/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "Licenciamento e Atualizações",
                                link: "/pt_br/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/java/quick-start",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Lógica Básica",
                                link: "/pt_br/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/python/first-command",
                            },
                            {
                                text: "Eventos",
                                link: "/pt_br/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/c/quick-start",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Lógica Básica",
                                link: "/pt_br/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API Overview",
                                link: "/pt_br/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "Callback Reference",
                                link: "/pt_br/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "Interface Map",
                                link: "/pt_br/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "Tasks",
                                link: "/pt_br/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "Events",
                                link: "/pt_br/plugin-dev/kotlin/events",
                            },
                            {
                                text: "Primeiro Comando",
                                link: "/pt_br/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "Migração da API v0.1 para a v0.2",
                                link: "/pt_br/plugin-dev/zig/migration",
                            },
                            {
                                text: "Chamadas síncronas e assíncronas",
                                link: "/pt_br/plugin-dev/zig/async",
                            },
                            {
                                text: "Como o plugin é executado",
                                link: "/pt_br/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/pt_br/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Eventos",
                                link: "/pt_br/plugin-dev/zig/events",
                            },
                            {
                                text: "Comandos",
                                link: "/pt_br/plugin-dev/zig/commands",
                            },
                            {
                                text: "Texto",
                                link: "/pt_br/plugin-dev/zig/text",
                            },
                            {
                                text: "Menus",
                                link: "/pt_br/plugin-dev/zig/menus",
                            },
                            {
                                text: "Perguntas no chat",
                                link: "/pt_br/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Itens",
                                link: "/pt_br/plugin-dev/zig/items",
                            },
                            {
                                text: "Agendamento",
                                link: "/pt_br/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Arquivos e configuração",
                                link: "/pt_br/plugin-dev/zig/files",
                            },
                            {
                                text: "Dados dos jogadores",
                                link: "/pt_br/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Rede",
                                link: "/pt_br/plugin-dev/zig/networking",
                            },
                            {
                                text: "Recursos e memória",
                                link: "/pt_br/plugin-dev/zig/memory",
                            },
                            {
                                text: "Histórico de versões",
                                link: "/pt_br/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Início Rápido",
                                link: "/pt_br/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/pt_br/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/pt_br/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "Events",
                                link: "/pt_br/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "Solução de Problemas",
                items: [
                    {
                        text: "Problemas Comuns",
                        link: "/pt_br/troubleshooting/common_issues",
                    },
                ],
            },
        ],

        socialLinks: [
            { icon: "github", link: "https://github.com/Pumpkin-MC/Pumpkin" },
            { icon: { svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M.632.55v22.9H2.28V24H0V0h2.28v.55zm7.043 7.26v1.157h.033c.309-.443.683-.784 1.117-1.024.433-.245.936-.365 1.5-.365.54 0 1.033.107 1.481.314.448.208.785.582 1.02 1.108.254-.374.6-.706 1.034-.992.434-.287.95-.43 1.546-.43.453 0 .872.056 1.26.167.388.11.716.286.993.53.276.245.489.559.646.951.152.392.23.863.23 1.417v5.728h-2.349V11.52c0-.286-.01-.559-.032-.812a1.755 1.755 0 0 0-.18-.66 1.106 1.106 0 0 0-.438-.448c-.194-.11-.457-.166-.785-.166-.332 0-.6.064-.803.189a1.38 1.38 0 0 0-.48.499 1.946 1.946 0 0 0-.231.696 5.56 5.56 0 0 0-.06.785v4.768h-2.35v-4.8c0-.254-.004-.503-.018-.752a2.074 2.074 0 0 0-.143-.688 1.052 1.052 0 0 0-.415-.503c-.194-.125-.476-.19-.854-.19-.111 0-.259.024-.439.074-.18.051-.36.143-.53.282a1.637 1.637 0 0 0-.439.595c-.12.259-.18.6-.18 1.02v4.966H5.46V7.81zm15.693 15.64V.55H21.72V0H24v24h-2.28v-.55z"/></svg>' }, link: "https://matrix.to/#/#pumpkin:pumpkinmc.org", ariaLabel: "Matrix" },
            { icon: "discord", link: "https://discord.gg/RNm224ZsDq" },
        ],

        logo: "/assets/favicon.ico",
        footer: {
            message: "Lançado sob a licença MIT.",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "Editar esta página no GitHub",
        },
        lastUpdated: {
            text: "Atualizado em",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
