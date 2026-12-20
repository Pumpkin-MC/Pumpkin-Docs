import { defineConfig } from "vitepress";

export const nlNL = defineConfig({
    lang: "nl-NL",
    description: "Een Minecraft-serversoftware met hoge prestaties, geschreven in Rust",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "Zoeken", buttonAriaLabel: "Zoeken" },
                    modal: {
                        displayDetails: "Gedetailleerde lijst weergeven",
                        resetButtonTitle: "Zoekopdracht wissen",
                        backButtonTitle: "Zoeken sluiten",
                        noResultsText: "Geen resultaten voor",
                        footer: {
                            selectText: "om te selecteren",
                            selectKeyAriaLabel: "enter",
                            navigateText: "om te navigeren",
                            navigateUpKeyAriaLabel: "pijl omhoog",
                            navigateDownKeyAriaLabel: "pijl omlaag",
                            closeText: "om te sluiten",
                            closeKeyAriaLabel: "escape"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "Benchmarks",
                link: "/nl_nl/about/benchmarks",
            },
            {
                text: "Beheer",
                link: "/nl_nl/admin/introduction",
            },
            {
                text: "Bijdragers",
                link: "/nl_nl/developer/introduction",
            },
            {
                text: "Plugins",
                link: "/nl_nl/plugin-dev/introduction",
            },
            {
                text: "Website",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "Over",
                items: [
                    { text: "Benchmarks", link: "/nl_nl/about/benchmarks" },
                    { text: "Helpen & Doneren", link: "/nl_nl/about/helping" },
                ],
            },
            {
                text: "Beheer",
                collapsed: false,
                items: [
                    { text: "Overzicht", link: "/nl_nl/admin/introduction" },
                    { text: "Migreren van Bukkit", link: "/nl_nl/admin/migrating-from-bukkit" },
                    { text: "Startup & World Conversion", link: "/nl_nl/admin/startup-options" },
                    { text: "Server Hosters Guide", link: "/nl_nl/admin/server-hosters" },
                    { text: "systemd Service", link: "/nl_nl/admin/systemd-service" },
                    { text: "Vine Behind nginx", link: "/nl_nl/admin/vine-behind-nginx" },
                    { text: "Server Data Files", link: "/nl_nl/admin/data-files" },
                    {
                        text: "Configuratie",
                        collapsed: true,
                        items: [
                            { text: "Introductie", link: "/nl_nl/config/introduction" },
                            { text: "Basis", link: "/nl_nl/config/basic" },
                            { text: "Java Edition", link: "/nl_nl/config/java" },
                            { text: "Wereld", link: "/nl_nl/config/world" },
                            { text: "Chat & Anti-Spam", link: "/nl_nl/config/chat" },
                            { text: "Commando's", link: "/nl_nl/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/nl_nl/config/bedrock" },
                            { text: "Proxy", link: "/nl_nl/config/proxy" },
                            { text: "Authenticatie", link: "/nl_nl/config/authentication" },
                            { text: "Pakketlimiet", link: "/nl_nl/config/packet-limiter" },
                            { text: "Compressie", link: "/nl_nl/config/compression" },
                            { text: "Resource Pack", link: "/nl_nl/config/resource-pack" },
                            { text: "Plugins", link: "/nl_nl/config/plugins" },
                            { text: "Serverlinks", link: "/nl_nl/config/server-links" },
                            { text: "Spelergegevens", link: "/nl_nl/config/player-data" },
                            { text: "Update Checker", link: "/nl_nl/config/update-checker" },
                            { text: "Logbestanden", link: "/nl_nl/config/logging" },
                            { text: "Query", link: "/nl_nl/config/query" },
                            { text: "Management (MSMP)", link: "/nl_nl/config/management" },
                            { text: "PVP", link: "/nl_nl/config/pvp" },
                            { text: "LAN Broadcast", link: "/nl_nl/config/lan-broadcast" },
                            { text: "Telemetry", link: "/nl_nl/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "Bijdragers",
                items: [
                    { text: "Introductie", link: "/nl_nl/developer/introduction" },
                    { text: "Bijdragegids", link: "/nl_nl/developer/contributing" },
                    { text: "Architectuur", link: "/nl_nl/developer/architecture" },
                    { text: "Gegevensextractor", link: "/nl_nl/developer/extractor" },
                    { text: "Codegeneratie", link: "/nl_nl/developer/codegen" },
                    { text: "Versies overzetten", link: "/nl_nl/developer/porting-versions" },
                    {
                        text: "Netwerken",
                        collapsed: true,
                        items: [
                            {
                                text: "Introductie",
                                link: "/nl_nl/developer/networking/",
                            },
                            {
                                text: "Metadata & Gesynchroniseerde Gegevens",
                                link: "/nl_nl/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overzicht",
                                        link: "/nl_nl/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Pakket toevoegen",
                                        link: "/nl_nl/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Authenticatie",
                                        link: "/nl_nl/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overzicht",
                                        link: "/nl_nl/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Pakket toevoegen",
                                        link: "/nl_nl/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Authenticatie",
                                        link: "/nl_nl/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/nl_nl/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Proxy-doorsturing",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overzicht",
                                        link: "/nl_nl/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/nl_nl/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/nl_nl/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/nl_nl/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/nl_nl/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "Blokken",
                        collapsed: true,
                        items: [
                            { text: "Overzicht", link: "/nl_nl/developer/blocks/" },
                            { text: "Blok toevoegen", link: "/nl_nl/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Items",
                        collapsed: true,
                        items: [
                            { text: "Overzicht", link: "/nl_nl/developer/items/" },
                            { text: "Item toevoegen", link: "/nl_nl/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Entities",
                        collapsed: true,
                        items: [
                            { text: "Overzicht & Hiërarchie", link: "/nl_nl/developer/entities/" },
                            { text: "Spawning & Tracking", link: "/nl_nl/developer/entities/spawning-and-tracking" },
                            { text: "Mob-AI & Doelen", link: "/nl_nl/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Commando's",
                        collapsed: true,
                        items: [
                            { text: "Overzicht & Dispatcher", link: "/nl_nl/developer/commands/" },
                            { text: "Commando toevoegen", link: "/nl_nl/developer/commands/adding-commands" },
                            { text: "Argumenten & Suggesties", link: "/nl_nl/developer/commands/arguments-and-suggestions" },
                            { text: "Uitvoering & Context", link: "/nl_nl/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Plugin-engine",
                        collapsed: true,
                        items: [
                            { text: "Overzicht", link: "/nl_nl/developer/plugins/" },
                            { text: "Plugin-loader toevoegen", link: "/nl_nl/developer/plugins/loaders" },
                            { text: "WASM-ondertekening & Verificatie", link: "/nl_nl/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "Wereld-engine", link: "/nl_nl/developer/world" },
                    { text: "Mobiele ontwikkeling", link: "/nl_nl/developer/mobile" },
                ],
            },
            {
                text: "Pluginontwikkeling",
                items: [
                    {
                        text: "Introductie",
                        link: "/nl_nl/plugin-dev/introduction",
                    },
                    {
                        text: "Migreren van Bukkit",
                        collapsed: true,
                        items: [
                            {
                                text: "Overzicht",
                                link: "/nl_nl/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Commando's",
                                link: "/nl_nl/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Inventarissen & GUI's",
                                link: "/nl_nl/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Configuratie & Gegevens",
                                link: "/nl_nl/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Project aanmaken",
                                link: "/nl_nl/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Basislogica",
                                link: "/nl_nl/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/rust/events",
                            },
                            {
                                text: "Commando's",
                                items: [
                                    {
                                        text: "Eerste commando",
                                        link: "/nl_nl/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Steen-papier-schaar",
                                        link: "/nl_nl/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Scheduling Tasks",
                                link: "/nl_nl/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "Licenties & Updates",
                                link: "/nl_nl/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/java/quick-start",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Basislogica",
                                link: "/nl_nl/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/python/first-command",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/c/quick-start",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Basislogica",
                                link: "/nl_nl/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API Overview",
                                link: "/nl_nl/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "Callback Reference",
                                link: "/nl_nl/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "Interface Map",
                                link: "/nl_nl/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "Tasks",
                                link: "/nl_nl/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/kotlin/events",
                            },
                            {
                                text: "Eerste commando",
                                link: "/nl_nl/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "Van API v0.1 naar v0.2",
                                link: "/nl_nl/plugin-dev/zig/migration",
                            },
                            {
                                text: "Synchrone en asynchrone aanroepen",
                                link: "/nl_nl/plugin-dev/zig/async",
                            },
                            {
                                text: "Hoe een plugin draait",
                                link: "/nl_nl/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/nl_nl/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/zig/events",
                            },
                            {
                                text: "Commando’s",
                                link: "/nl_nl/plugin-dev/zig/commands",
                            },
                            {
                                text: "Tekst",
                                link: "/nl_nl/plugin-dev/zig/text",
                            },
                            {
                                text: "Menu’s",
                                link: "/nl_nl/plugin-dev/zig/menus",
                            },
                            {
                                text: "Vragen in de chat",
                                link: "/nl_nl/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Voorwerpen",
                                link: "/nl_nl/plugin-dev/zig/items",
                            },
                            {
                                text: "Taken plannen",
                                link: "/nl_nl/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Bestanden en instellingen",
                                link: "/nl_nl/plugin-dev/zig/files",
                            },
                            {
                                text: "Spelersgegevens",
                                link: "/nl_nl/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Netwerk",
                                link: "/nl_nl/plugin-dev/zig/networking",
                            },
                            {
                                text: "Handles en geheugen",
                                link: "/nl_nl/plugin-dev/zig/memory",
                            },
                            {
                                text: "Wijzigingen",
                                link: "/nl_nl/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/nl_nl/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/nl_nl/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/nl_nl/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "Events",
                                link: "/nl_nl/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "Probleemoplossing",
                items: [
                    {
                        text: "Veelvoorkomende problemen",
                        link: "/nl_nl/troubleshooting/common_issues",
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
            message: "Uitgebracht onder de MIT-licentie.",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "Bewerk deze pagina op GitHub",
        },
        lastUpdated: {
            text: "Laatst bijgewerkt op",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
