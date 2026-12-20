import { defineConfig } from "vitepress";

export const deDE = defineConfig({
    lang: "de-DE",
    description: "Hochperformante Minecraft-Server-Software in Rust",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "Suchen", buttonAriaLabel: "Suchen" },
                    modal: {
                        displayDetails: "Detaillierte Liste anzeigen",
                        resetButtonTitle: "Suche zurücksetzen",
                        backButtonTitle: "Suche schließen",
                        noResultsText: "Keine Ergebnisse für",
                        footer: {
                            selectText: "zum Auswählen",
                            selectKeyAriaLabel: "Eingabetaste",
                            navigateText: "zum Navigieren",
                            navigateUpKeyAriaLabel: "Pfeil nach oben",
                            navigateDownKeyAriaLabel: "Pfeil nach unten",
                            closeText: "zum Schließen",
                            closeKeyAriaLabel: "Escape"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "Benchmarks",
                link: "/de_de/about/benchmarks",
            },
            {
                text: "Administration",
                link: "/de_de/admin/introduction",
            },
            {
                text: "Mitwirkende",
                link: "/de_de/developer/introduction",
            },
            {
                text: "Plugins",
                link: "/de_de/plugin-dev/introduction",
            },
            {
                text: "Webseite",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "Über",
                items: [
                    { text: "Benchmarks", link: "/de_de/about/benchmarks" },
                    { text: "Helfen & Spenden", link: "/de_de/about/helping" },
                ],
            },
            {
                text: "Administration",
                collapsed: false,
                items: [
                    { text: "Übersicht", link: "/de_de/admin/introduction" },
                    { text: "Migration von Bukkit", link: "/de_de/admin/migrating-from-bukkit" },
                    { text: "Startup & World Conversion", link: "/de_de/admin/startup-options" },
                    { text: "Server Hosters Guide", link: "/de_de/admin/server-hosters" },
                    { text: "systemd Service", link: "/de_de/admin/systemd-service" },
                    { text: "Vine Behind nginx", link: "/de_de/admin/vine-behind-nginx" },
                    { text: "Server Data Files", link: "/de_de/admin/data-files" },
                    {
                        text: "Konfiguration",
                        collapsed: true,
                        items: [
                            { text: "Einführung", link: "/de_de/config/introduction" },
                            { text: "Grundkonfiguration", link: "/de_de/config/basic" },
                            { text: "Java Edition", link: "/de_de/config/java" },
                            { text: "Welt", link: "/de_de/config/world" },
                            { text: "Chat & Anti-Spam", link: "/de_de/config/chat" },
                            { text: "Befehle", link: "/de_de/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/de_de/config/bedrock" },
                            { text: "Proxy", link: "/de_de/config/proxy" },
                            { text: "Authentifizierung", link: "/de_de/config/authentication" },
                            { text: "Paket-Begrenzer", link: "/de_de/config/packet-limiter" },
                            { text: "Kompression", link: "/de_de/config/compression" },
                            { text: "Ressourcenpaket", link: "/de_de/config/resource-pack" },
                            { text: "Plugins", link: "/de_de/config/plugins" },
                            { text: "Server-Links", link: "/de_de/config/server-links" },
                            { text: "Spielerdaten", link: "/de_de/config/player-data" },
                            { text: "Update Checker", link: "/de_de/config/update-checker" },
                            { text: "Logging", link: "/de_de/config/logging" },
                            { text: "Query", link: "/de_de/config/query" },
                            { text: "Management (MSMP)", link: "/de_de/config/management" },
                            { text: "PVP", link: "/de_de/config/pvp" },
                            { text: "LAN-Broadcast", link: "/de_de/config/lan-broadcast" },
                            { text: "Telemetry", link: "/de_de/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "Mitwirkende",
                items: [
                    { text: "Einführung", link: "/de_de/developer/introduction" },
                    { text: "Beitragsleitfaden", link: "/de_de/developer/contributing" },
                    { text: "Architektur", link: "/de_de/developer/architecture" },
                    { text: "Daten-Extraktor", link: "/de_de/developer/extractor" },
                    { text: "Code-Generierung", link: "/de_de/developer/codegen" },
                    { text: "Versionen portieren", link: "/de_de/developer/porting-versions" },
                    {
                        text: "Netzwerk",
                        collapsed: true,
                        items: [
                            {
                                text: "Einführung",
                                link: "/de_de/developer/networking/",
                            },
                            {
                                text: "Metadaten & Synchronisierte Daten",
                                link: "/de_de/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Übersicht",
                                        link: "/de_de/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Paket hinzufügen",
                                        link: "/de_de/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Authentifizierung",
                                        link: "/de_de/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Übersicht",
                                        link: "/de_de/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Paket hinzufügen",
                                        link: "/de_de/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Authentifizierung",
                                        link: "/de_de/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/de_de/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Proxy-Weiterleitung",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Übersicht",
                                        link: "/de_de/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/de_de/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/de_de/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/de_de/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/de_de/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "Blöcke",
                        collapsed: true,
                        items: [
                            { text: "Übersicht", link: "/de_de/developer/blocks/" },
                            { text: "Block hinzufügen", link: "/de_de/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Gegenstände",
                        collapsed: true,
                        items: [
                            { text: "Übersicht", link: "/de_de/developer/items/" },
                            { text: "Gegenstand hinzufügen", link: "/de_de/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Entities",
                        collapsed: true,
                        items: [
                            { text: "Übersicht & Hierarchie", link: "/de_de/developer/entities/" },
                            { text: "Spawning & Tracking", link: "/de_de/developer/entities/spawning-and-tracking" },
                            { text: "Mob-KI & Ziele", link: "/de_de/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Befehle",
                        collapsed: true,
                        items: [
                            { text: "Übersicht & Dispatcher", link: "/de_de/developer/commands/" },
                            { text: "Befehl hinzufügen", link: "/de_de/developer/commands/adding-commands" },
                            { text: "Argumente & Vorschläge", link: "/de_de/developer/commands/arguments-and-suggestions" },
                            { text: "Ausführung & Kontext", link: "/de_de/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Plugin-Engine",
                        collapsed: true,
                        items: [
                            { text: "Übersicht", link: "/de_de/developer/plugins/" },
                            { text: "Plugin-Loader hinzufügen", link: "/de_de/developer/plugins/loaders" },
                            { text: "WASM-Signierung & Verifizierung", link: "/de_de/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "Welt-Engine", link: "/de_de/developer/world" },
                    { text: "Mobile Entwicklung", link: "/de_de/developer/mobile" },
                ],
            },
            {
                text: "Plugin-Entwicklung",
                items: [
                    {
                        text: "Einführung",
                        link: "/de_de/plugin-dev/introduction",
                    },
                    {
                        text: "Migration von Bukkit",
                        collapsed: true,
                        items: [
                            {
                                text: "Übersicht",
                                link: "/de_de/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Befehle",
                                link: "/de_de/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Events",
                                link: "/de_de/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Inventare & GUIs",
                                link: "/de_de/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Konfiguration & Daten",
                                link: "/de_de/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Projekt erstellen",
                                link: "/de_de/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Grundlogik",
                                link: "/de_de/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Events",
                                link: "/de_de/plugin-dev/rust/events",
                            },
                            {
                                text: "Befehle",
                                items: [
                                    {
                                        text: "Erster Befehl",
                                        link: "/de_de/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Schere-Stein-Papier",
                                        link: "/de_de/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Scheduling Tasks",
                                link: "/de_de/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "Lizenzierung & Updates",
                                link: "/de_de/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/java/quick-start",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Grundlogik",
                                link: "/de_de/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/python/first-command",
                            },
                            {
                                text: "Events",
                                link: "/de_de/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/c/quick-start",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Grundlogik",
                                link: "/de_de/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API Overview",
                                link: "/de_de/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "Callback Reference",
                                link: "/de_de/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "Interface Map",
                                link: "/de_de/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "Tasks",
                                link: "/de_de/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "Events",
                                link: "/de_de/plugin-dev/kotlin/events",
                            },
                            {
                                text: "Erster Befehl",
                                link: "/de_de/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "Umstieg von API v0.1 auf v0.2",
                                link: "/de_de/plugin-dev/zig/migration",
                            },
                            {
                                text: "Synchrone und asynchrone Aufrufe",
                                link: "/de_de/plugin-dev/zig/async",
                            },
                            {
                                text: "Wie ein Plugin läuft",
                                link: "/de_de/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/de_de/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Ereignisse",
                                link: "/de_de/plugin-dev/zig/events",
                            },
                            {
                                text: "Befehle",
                                link: "/de_de/plugin-dev/zig/commands",
                            },
                            {
                                text: "Text",
                                link: "/de_de/plugin-dev/zig/text",
                            },
                            {
                                text: "Menüs",
                                link: "/de_de/plugin-dev/zig/menus",
                            },
                            {
                                text: "Fragen im Chat",
                                link: "/de_de/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Gegenstände",
                                link: "/de_de/plugin-dev/zig/items",
                            },
                            {
                                text: "Aufgaben",
                                link: "/de_de/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Dateien und Konfiguration",
                                link: "/de_de/plugin-dev/zig/files",
                            },
                            {
                                text: "Spielerdaten",
                                link: "/de_de/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Netzwerk",
                                link: "/de_de/plugin-dev/zig/networking",
                            },
                            {
                                text: "Handles und Speicher",
                                link: "/de_de/plugin-dev/zig/memory",
                            },
                            {
                                text: "Änderungen",
                                link: "/de_de/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Schnellstart",
                                link: "/de_de/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/de_de/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/de_de/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "Events",
                                link: "/de_de/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "Fehlerbehebung",
                items: [
                    {
                        text: "Häufige Probleme",
                        link: "/de_de/troubleshooting/common_issues",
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
            message: "Veröffentlicht unter der MIT-Lizenz.",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "Diese Seite auf GitHub bearbeiten",
        },
        lastUpdated: {
            text: "Aktualisiert am",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
