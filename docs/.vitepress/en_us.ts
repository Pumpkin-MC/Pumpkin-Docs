import { defineConfig } from "vitepress";

export const enUS = defineConfig({
    lang: "en-US",
    description: "A High-performance Minecraft server software written in Rust",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        // https://vitepress.dev/reference/default-theme-config
        search: {
            provider: "local",
        },
        nav: [
            {
                text: "Benchmarks",
                link: "/about/benchmarks",
            },
            {
                text: "Administration",
                link: "/admin/introduction",
            },
            {
                text: "Contributors",
                link: "/developer/introduction",
            },
            {
                text: "Plugins",
                link: "/plugin-dev/introduction",
            },
            {
                text: "Website",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "About",
                items: [
                    { text: "Benchmarks", link: "/about/benchmarks" },
                    { text: "Helping & Donating", link: "/about/helping" },
                ],
            },
            {
                text: "Administration",
                collapsed: false,
                items: [
                    { text: "Overview", link: "/admin/introduction" },
                    { text: "Migrating from Bukkit", link: "/admin/migrating-from-bukkit" },
                    { text: "Startup & World Conversion", link: "/admin/startup-options" },
                    { text: "Server Hosters Guide", link: "/admin/server-hosters" },
                    { text: "systemd Service", link: "/admin/systemd-service" },
                    { text: "Vine Behind nginx", link: "/admin/vine-behind-nginx" },
                    { text: "Server Data Files", link: "/admin/data-files" },
                    {
                        text: "Configuration",
                        collapsed: true,
                        items: [
                            { text: "Introduction", link: "/config/introduction" },
                            { text: "Basic", link: "/config/basic" },
                            { text: "Java Edition", link: "/config/java" },
                            { text: "World", link: "/config/world" },
                            { text: "Chat & Anti-Spam", link: "/config/chat" },
                            { text: "Commands", link: "/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/config/bedrock" },
                            { text: "Proxy", link: "/config/proxy" },
                            { text: "Authentication", link: "/config/authentication" },
                            { text: "Packet Limiter", link: "/config/packet-limiter" },
                            { text: "Compression", link: "/config/compression" },
                            { text: "Resource Pack", link: "/config/resource-pack" },
                            { text: "Plugins", link: "/config/plugins" },
                            { text: "Server Links", link: "/config/server-links" },
                            { text: "Player Data", link: "/config/player-data" },
                            { text: "Update Checker", link: "/config/update-checker" },
                            { text: "Logging", link: "/config/logging" },
                            { text: "Query", link: "/config/query" },
                            { text: "Management (MSMP)", link: "/config/management" },
                            { text: "PVP", link: "/config/pvp" },
                            { text: "LAN Broadcast", link: "/config/lan-broadcast" },
                            { text: "Telemetry", link: "/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "Contributors",
                items: [
                    { text: "Introduction", link: "/developer/introduction" },
                    { text: "Contributing Guide", link: "/developer/contributing" },
                    { text: "Architecture", link: "/developer/architecture" },
                    { text: "Data Extractor", link: "/developer/extractor" },
                    { text: "Code Generation", link: "/developer/codegen" },
                    { text: "Porting Versions", link: "/developer/porting-versions" },
                    {
                        text: "Networking",
                        collapsed: true,
                        items: [
                            {
                                text: "Introduction",
                                link: "/developer/networking/",
                            },
                            {
                                text: "Metadata & Synced Data",
                                link: "/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overview",
                                        link: "/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Adding a Packet",
                                        link: "/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Authentication",
                                        link: "/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overview",
                                        link: "/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Adding a Packet",
                                        link: "/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Authentication",
                                        link: "/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Proxy Forwarding",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Overview",
                                        link: "/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "Blocks",
                        collapsed: true,
                        items: [
                            { text: "Overview", link: "/developer/blocks/" },
                            { text: "Adding a Block", link: "/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Items",
                        collapsed: true,
                        items: [
                            { text: "Overview", link: "/developer/items/" },
                            { text: "Adding an Item", link: "/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Entities",
                        collapsed: true,
                        items: [
                            { text: "Overview & Hierarchy", link: "/developer/entities/" },
                            { text: "Spawning & Tracking", link: "/developer/entities/spawning-and-tracking" },
                            { text: "Mob AI & Goals", link: "/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Commands",
                        collapsed: true,
                        items: [
                            { text: "Overview & Dispatcher", link: "/developer/commands/" },
                            { text: "Adding a Command", link: "/developer/commands/adding-commands" },
                            { text: "Arguments & Suggestions", link: "/developer/commands/arguments-and-suggestions" },
                            { text: "Execution & Context", link: "/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Plugin Engine",
                        collapsed: true,
                        items: [
                            { text: "Overview", link: "/developer/plugins/" },
                            {
                                text: "Plugin API Compiler",
                                collapsed: true,
                                items: [
                                    { text: "Overview", link: "/developer/plugins/api-compiler" },
                                    { text: "Methods and resources", link: "/developer/plugins/api-compiler/methods" },
                                    { text: "Events", link: "/developer/plugins/api-compiler/events" },
                                    { text: "Version compatibility", link: "/developer/plugins/api-compiler/compatibility" },
                                    { text: "Compiler commands", link: "/developer/plugins/api-compiler/commands" },
                                    { text: "Adding a function", link: "/developer/plugins/api-compiler/adding-a-function" },
                                    { text: "Type mapping", link: "/developer/plugins/api-compiler/type-mapping" },
                                    { text: "Compiler internals", link: "/developer/plugins/api-compiler/internals" },
                                ],
                            },
                            { text: "Adding a Plugin Loader", link: "/developer/plugins/loaders" },
                            { text: "WASM Signing & Verification", link: "/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "World Engine", link: "/developer/world" },
                    { text: "Mobile Development", link: "/developer/mobile" },
                ],
            },
            {
                text: "Plugin Development",
                items: [
                    {
                        text: "Introduction",
                        link: "/plugin-dev/introduction",
                    },
                    {
                        text: "Migrating from Bukkit",
                        collapsed: true,
                        items: [
                            {
                                text: "Overview",
                                link: "/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Commands",
                                link: "/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Inventories & GUIs",
                                link: "/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Configuration & Data",
                                link: "/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Creating Project",
                                link: "/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Basic Logic",
                                link: "/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/rust/events",
                            },
                            {
                                text: "Commands",
                                items: [
                                    {
                                        text: "First Command",
                                        link: "/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Rock-Paper-Scissors",
                                        link: "/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Scheduling Tasks",
                                link: "/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "Licensing & Updates",
                                link: "/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/java/quick-start",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/python/first-command",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/python/events",
                            },
                            {
                                text: "Players, Worlds, and Entities",
                                link: "/plugin-dev/python/players-and-worlds",
                            },
                            {
                                text: "Items, Inventories, and Recipes",
                                link: "/plugin-dev/python/items",
                            },
                            {
                                text: "Data, Tasks, and Plugin Messages",
                                link: "/plugin-dev/python/data",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/c/quick-start",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API Overview",
                                link: "/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "Callback Reference",
                                link: "/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "Interface Map",
                                link: "/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "Tasks",
                                link: "/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/kotlin/events",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "Migrate from API v0.1 to v0.2",
                                link: "/plugin-dev/zig/migration",
                            },
                            {
                                text: "Sync and Async Calls",
                                link: "/plugin-dev/zig/async",
                            },
                            {
                                text: "How a plugin runs",
                                link: "/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/zig/events",
                            },
                            {
                                text: "Commands",
                                link: "/plugin-dev/zig/commands",
                            },
                            {
                                text: "Text",
                                link: "/plugin-dev/zig/text",
                            },
                            {
                                text: "Menus",
                                link: "/plugin-dev/zig/menus",
                            },
                            {
                                text: "Chat Prompts",
                                link: "/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Items",
                                link: "/plugin-dev/zig/items",
                            },
                            {
                                text: "Scheduling",
                                link: "/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Files and Configuration",
                                link: "/plugin-dev/zig/files",
                            },
                            {
                                text: "Player Data",
                                link: "/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Networking",
                                link: "/plugin-dev/zig/networking",
                            },
                            {
                                text: "Handles and Memory",
                                link: "/plugin-dev/zig/memory",
                            },
                            {
                                text: "Changelog",
                                link: "/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Quick Start",
                                link: "/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "Events",
                                link: "/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "Troubleshooting",
                items: [
                    {
                        text: "Common Issues",
                        link: "/troubleshooting/common_issues",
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
            message: "Released under the MIT License.",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "Edit this page on GitHub",
        },
        lastUpdated: {
            text: "Updated at",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
