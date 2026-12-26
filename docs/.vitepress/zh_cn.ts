import { defineConfig } from "vitepress";

export const zhCN = defineConfig({
    lang: "zh-CN",
    description: "使用 Rust 编写的高性能 Minecraft 服务器软件",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "搜索", buttonAriaLabel: "搜索" },
                    modal: {
                        displayDetails: "显示详细列表",
                        resetButtonTitle: "清除搜索",
                        backButtonTitle: "关闭搜索",
                        noResultsText: "没有找到相关结果",
                        footer: {
                            selectText: "选择",
                            selectKeyAriaLabel: "回车",
                            navigateText: "切换",
                            navigateUpKeyAriaLabel: "上方向键",
                            navigateDownKeyAriaLabel: "下方向键",
                            closeText: "关闭",
                            closeKeyAriaLabel: "Esc"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "性能基准",
                link: "/zh_cn/about/benchmarks",
            },
            {
                text: "管理",
                link: "/zh_cn/admin/introduction",
            },
            {
                text: "贡献者",
                link: "/zh_cn/developer/introduction",
            },
            {
                text: "插件开发",
                link: "/zh_cn/plugin-dev/introduction",
            },
            {
                text: "官网",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "关于",
                items: [
                    { text: "性能基准", link: "/zh_cn/about/benchmarks" },
                    { text: "帮助与捐赠", link: "/zh_cn/about/helping" },
                ],
            },
            {
                text: "管理",
                collapsed: false,
                items: [
                    { text: "概述", link: "/zh_cn/admin/introduction" },
                    { text: "从 Bukkit 迁移", link: "/zh_cn/admin/migrating-from-bukkit" },
                    { text: "启动与世界转换", link: "/zh_cn/admin/startup-options" },
                    { text: "服主与托管服务商指南", link: "/zh_cn/admin/server-hosters" },
                    { text: "systemd 服务", link: "/zh_cn/admin/systemd-service" },
                    { text: "在 nginx 后方运行 Vine", link: "/zh_cn/admin/vine-behind-nginx" },
                    { text: "服务器数据文件", link: "/zh_cn/admin/data-files" },
                    {
                        text: "配置",
                        collapsed: true,
                        items: [
                            { text: "介绍", link: "/zh_cn/config/introduction" },
                            { text: "基础配置", link: "/zh_cn/config/basic" },
                            { text: "Java 版", link: "/zh_cn/config/java" },
                            { text: "世界", link: "/zh_cn/config/world" },
                            { text: "聊天与反垃圾", link: "/zh_cn/config/chat" },
                            { text: "命令", link: "/zh_cn/config/commands" },
                            { text: "基岩版与 NetherNet", link: "/zh_cn/config/bedrock" },
                            { text: "代理", link: "/zh_cn/config/proxy" },
                            { text: "身份验证", link: "/zh_cn/config/authentication" },
                            { text: "数据包限制器", link: "/zh_cn/config/packet-limiter" },
                            { text: "压缩", link: "/zh_cn/config/compression" },
                            { text: "资源包", link: "/zh_cn/config/resource-pack" },
                            { text: "插件", link: "/zh_cn/config/plugins" },
                            { text: "服务器链接", link: "/zh_cn/config/server-links" },
                            { text: "玩家数据", link: "/zh_cn/config/player-data" },
                            { text: "更新检查器", link: "/zh_cn/config/update-checker" },
                            { text: "日志", link: "/zh_cn/config/logging" },
                            { text: "Query", link: "/zh_cn/config/query" },
                            { text: "管理服务器 (MSMP)", link: "/zh_cn/config/management" },
                            { text: "PVP", link: "/zh_cn/config/pvp" },
                            { text: "局域网广播", link: "/zh_cn/config/lan-broadcast" },
                            { text: "遥测", link: "/zh_cn/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "贡献者",
                items: [
                    { text: "介绍", link: "/zh_cn/developer/introduction" },
                    { text: "贡献指南", link: "/zh_cn/developer/contributing" },
                    { text: "架构", link: "/zh_cn/developer/architecture" },
                    { text: "数据提取器", link: "/zh_cn/developer/extractor" },
                    { text: "代码生成", link: "/zh_cn/developer/codegen" },
                    { text: "版本迁移", link: "/zh_cn/developer/porting-versions" },
                    {
                        text: "网络",
                        collapsed: true,
                        items: [
                            {
                                text: "介绍",
                                link: "/zh_cn/developer/networking/",
                            },
                            {
                                text: "元数据与同步数据",
                                link: "/zh_cn/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概述",
                                        link: "/zh_cn/developer/networking/java/overview",
                                    },
                                    {
                                        text: "添加数据包",
                                        link: "/zh_cn/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "身份验证",
                                        link: "/zh_cn/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概述",
                                        link: "/zh_cn/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "添加数据包",
                                        link: "/zh_cn/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "身份验证",
                                        link: "/zh_cn/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/zh_cn/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "代理转发",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概述",
                                        link: "/zh_cn/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/zh_cn/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/zh_cn/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/zh_cn/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/zh_cn/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "方块",
                        collapsed: true,
                        items: [
                            { text: "概述", link: "/zh_cn/developer/blocks/" },
                            { text: "添加方块", link: "/zh_cn/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "物品",
                        collapsed: true,
                        items: [
                            { text: "概述", link: "/zh_cn/developer/items/" },
                            { text: "添加物品", link: "/zh_cn/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "实体",
                        collapsed: true,
                        items: [
                            { text: "概述与层级", link: "/zh_cn/developer/entities/" },
                            { text: "生成与追踪", link: "/zh_cn/developer/entities/spawning-and-tracking" },
                            { text: "生物 AI 与目标", link: "/zh_cn/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "命令",
                        collapsed: true,
                        items: [
                            { text: "概述与调度器", link: "/zh_cn/developer/commands/" },
                            { text: "添加命令", link: "/zh_cn/developer/commands/adding-commands" },
                            { text: "参数与建议", link: "/zh_cn/developer/commands/arguments-and-suggestions" },
                            { text: "执行与上下文", link: "/zh_cn/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "插件引擎",
                        collapsed: true,
                        items: [
                            { text: "概述", link: "/zh_cn/developer/plugins/" },
                            {
                                text: "插件 API 编译器",
                                collapsed: true,
                                items: [
                                    { text: "概述", link: "/zh_cn/developer/plugins/api-compiler" },
                                    { text: "方法与资源", link: "/zh_cn/developer/plugins/api-compiler/methods" },
                                    { text: "事件", link: "/zh_cn/developer/plugins/api-compiler/events" },
                                    { text: "版本兼容性", link: "/zh_cn/developer/plugins/api-compiler/compatibility" },
                                    { text: "编译器命令", link: "/zh_cn/developer/plugins/api-compiler/commands" },
                                    { text: "添加函数", link: "/zh_cn/developer/plugins/api-compiler/adding-a-function" },
                                    { text: "类型映射", link: "/zh_cn/developer/plugins/api-compiler/type-mapping" },
                                    { text: "编译器内部原理", link: "/zh_cn/developer/plugins/api-compiler/internals" },
                                ],
                            },
                            { text: "添加插件加载器", link: "/zh_cn/developer/plugins/loaders" },
                            { text: "WASM 签名与校验", link: "/zh_cn/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "世界引擎", link: "/zh_cn/developer/world" },
                    { text: "移动端开发", link: "/zh_cn/developer/mobile" },
                ],
            },
            {
                text: "插件开发",
                items: [
                    {
                        text: "介绍",
                        link: "/zh_cn/plugin-dev/introduction",
                    },
                    {
                        text: "从 Bukkit 迁移",
                        collapsed: true,
                        items: [
                            {
                                text: "概述",
                                link: "/zh_cn/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "命令",
                                link: "/zh_cn/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "物品栏与 GUI",
                                link: "/zh_cn/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "配置与数据",
                                link: "/zh_cn/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "创建项目",
                                link: "/zh_cn/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "基本逻辑",
                                link: "/zh_cn/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/rust/events",
                            },
                            {
                                text: "命令",
                                items: [
                                    {
                                        text: "首个命令",
                                        link: "/zh_cn/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "剪刀石头布",
                                        link: "/zh_cn/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "调度任务",
                                link: "/zh_cn/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "许可证与更新",
                                link: "/zh_cn/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/java/quick-start",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/python/quick-start",
                            },
                            {
                                text: "基本逻辑",
                                link: "/zh_cn/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/python/first-command",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/c/quick-start",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/go/quick-start",
                            },
                            {
                                text: "基本逻辑",
                                link: "/zh_cn/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API 概览",
                                link: "/zh_cn/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "回调参考",
                                link: "/zh_cn/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "接口对照表",
                                link: "/zh_cn/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "任务",
                                link: "/zh_cn/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/kotlin/events",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "从插件 API v0.1 迁移到 v0.2",
                                link: "/zh_cn/plugin-dev/zig/migration",
                            },
                            {
                                text: "同步和异步调用",
                                link: "/zh_cn/plugin-dev/zig/async",
                            },
                            {
                                text: "插件如何运行",
                                link: "/zh_cn/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/zh_cn/plugin-dev/zig/gametest",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/zig/events",
                            },
                            {
                                text: "命令",
                                link: "/zh_cn/plugin-dev/zig/commands",
                            },
                            {
                                text: "文本",
                                link: "/zh_cn/plugin-dev/zig/text",
                            },
                            {
                                text: "菜单",
                                link: "/zh_cn/plugin-dev/zig/menus",
                            },
                            {
                                text: "聊天提示",
                                link: "/zh_cn/plugin-dev/zig/prompts",
                            },
                            {
                                text: "物品",
                                link: "/zh_cn/plugin-dev/zig/items",
                            },
                            {
                                text: "调度",
                                link: "/zh_cn/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "文件与配置",
                                link: "/zh_cn/plugin-dev/zig/files",
                            },
                            {
                                text: "玩家数据",
                                link: "/zh_cn/plugin-dev/zig/player-data",
                            },
                            {
                                text: "网络",
                                link: "/zh_cn/plugin-dev/zig/networking",
                            },
                            {
                                text: "句柄与内存",
                                link: "/zh_cn/plugin-dev/zig/memory",
                            },
                            {
                                text: "更新日志",
                                link: "/zh_cn/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "快速入门",
                                link: "/zh_cn/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "基本逻辑",
                                link: "/zh_cn/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "首个命令",
                                link: "/zh_cn/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "事件",
                                link: "/zh_cn/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "故障排除",
                items: [
                    {
                        text: "常见问题",
                        link: "/zh_cn/troubleshooting/common_issues",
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
            message: "基于 MIT 许可发布。",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "在 GitHub 上编辑此页面",
        },
        lastUpdated: {
            text: "最后更新于",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
