import { defineConfig } from "vitepress";

export const jaJP = defineConfig({
    lang: "ja-JP",
    description: "Rust で書かれた高性能 Minecraft サーバーソフトウェア",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "検索", buttonAriaLabel: "検索" },
                    modal: {
                        displayDetails: "詳細リストを表示",
                        resetButtonTitle: "検索をリセット",
                        backButtonTitle: "検索を閉じる",
                        noResultsText: "一致する結果がありません",
                        footer: {
                            selectText: "で選択",
                            selectKeyAriaLabel: "Enter",
                            navigateText: "で移動",
                            navigateUpKeyAriaLabel: "上矢印",
                            navigateDownKeyAriaLabel: "下矢印",
                            closeText: "で閉じる",
                            closeKeyAriaLabel: "Esc"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "ベンチマーク",
                link: "/ja_jp/about/benchmarks",
            },
            {
                text: "管理",
                link: "/ja_jp/admin/introduction",
            },
            {
                text: "開発者・貢献者",
                link: "/ja_jp/developer/introduction",
            },
            {
                text: "プラグイン",
                link: "/ja_jp/plugin-dev/introduction",
            },
            {
                text: "ウェブサイト",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "概要",
                items: [
                    { text: "ベンチマーク", link: "/ja_jp/about/benchmarks" },
                    { text: "ヘルプと寄付", link: "/ja_jp/about/helping" },
                ],
            },
            {
                text: "管理",
                collapsed: false,
                items: [
                    { text: "概要", link: "/ja_jp/admin/introduction" },
                    { text: "Bukkit からの移行", link: "/ja_jp/admin/migrating-from-bukkit" },
                    { text: "起動とワールド変換", link: "/ja_jp/admin/startup-options" },
                    { text: "サーバーホスティングガイド", link: "/ja_jp/admin/server-hosters" },
                    { text: "systemd サービス", link: "/ja_jp/admin/systemd-service" },
                    { text: "nginx 背後の Vine", link: "/ja_jp/admin/vine-behind-nginx" },
                    { text: "サーバーデータファイル", link: "/ja_jp/admin/data-files" },
                    {
                        text: "設定",
                        collapsed: true,
                        items: [
                            { text: "はじめに", link: "/ja_jp/config/introduction" },
                            { text: "基本設定", link: "/ja_jp/config/basic" },
                            { text: "Java Edition", link: "/ja_jp/config/java" },
                            { text: "ワールド", link: "/ja_jp/config/world" },
                            { text: "チャット・スパム防止", link: "/ja_jp/config/chat" },
                            { text: "コマンド", link: "/ja_jp/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/ja_jp/config/bedrock" },
                            { text: "プロキシ", link: "/ja_jp/config/proxy" },
                            { text: "認証", link: "/ja_jp/config/authentication" },
                            { text: "パケットリミッター", link: "/ja_jp/config/packet-limiter" },
                            { text: "圧縮", link: "/ja_jp/config/compression" },
                            { text: "リソースパック", link: "/ja_jp/config/resource-pack" },
                            { text: "プラグイン", link: "/ja_jp/config/plugins" },
                            { text: "サーバーリンク", link: "/ja_jp/config/server-links" },
                            { text: "プレイヤーデータ", link: "/ja_jp/config/player-data" },
                            { text: "アップデートチェッカー", link: "/ja_jp/config/update-checker" },
                            { text: "ロギング", link: "/ja_jp/config/logging" },
                            { text: "Query", link: "/ja_jp/config/query" },
                            { text: "管理サーバー (MSMP)", link: "/ja_jp/config/management" },
                            { text: "PVP", link: "/ja_jp/config/pvp" },
                            { text: "LAN ブロードキャスト", link: "/ja_jp/config/lan-broadcast" },
                            { text: "テレメトリ", link: "/ja_jp/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "開発者",
                items: [
                    { text: "はじめに", link: "/ja_jp/developer/introduction" },
                    { text: "貢献ガイド", link: "/ja_jp/developer/contributing" },
                    { text: "アーキテクチャ", link: "/ja_jp/developer/architecture" },
                    { text: "データ抽出ツール", link: "/ja_jp/developer/extractor" },
                    { text: "コード生成", link: "/ja_jp/developer/codegen" },
                    { text: "バージョン移行", link: "/ja_jp/developer/porting-versions" },
                    {
                        text: "ネットワーキング",
                        collapsed: true,
                        items: [
                            {
                                text: "はじめに",
                                link: "/ja_jp/developer/networking/",
                            },
                            {
                                text: "メタデータと同期データ",
                                link: "/ja_jp/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概要",
                                        link: "/ja_jp/developer/networking/java/overview",
                                    },
                                    {
                                        text: "パケットの追加",
                                        link: "/ja_jp/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "認証",
                                        link: "/ja_jp/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概要",
                                        link: "/ja_jp/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "パケットの追加",
                                        link: "/ja_jp/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "認証",
                                        link: "/ja_jp/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/ja_jp/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "プロキシ転送",
                                collapsed: true,
                                items: [
                                    {
                                        text: "概要",
                                        link: "/ja_jp/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/ja_jp/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/ja_jp/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/ja_jp/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/ja_jp/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "ブロック",
                        collapsed: true,
                        items: [
                            { text: "概要", link: "/ja_jp/developer/blocks/" },
                            { text: "ブロックの追加", link: "/ja_jp/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "アイテム",
                        collapsed: true,
                        items: [
                            { text: "概要", link: "/ja_jp/developer/items/" },
                            { text: "アイテムの追加", link: "/ja_jp/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "エンティティ",
                        collapsed: true,
                        items: [
                            { text: "概要と階層", link: "/ja_jp/developer/entities/" },
                            { text: "スポーンと追跡", link: "/ja_jp/developer/entities/spawning-and-tracking" },
                            { text: "Mob AI とゴール", link: "/ja_jp/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "コマンド",
                        collapsed: true,
                        items: [
                            { text: "概要とディスパッチャー", link: "/ja_jp/developer/commands/" },
                            { text: "コマンドの追加", link: "/ja_jp/developer/commands/adding-commands" },
                            { text: "引数とサジェスト", link: "/ja_jp/developer/commands/arguments-and-suggestions" },
                            { text: "実行とコンテキスト", link: "/ja_jp/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "プラグインエンジン",
                        collapsed: true,
                        items: [
                            { text: "概要", link: "/ja_jp/developer/plugins/" },
                            { text: "プラグインローダーの追加", link: "/ja_jp/developer/plugins/loaders" },
                            { text: "WASM 署名と検証", link: "/ja_jp/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "ワールドエンジン", link: "/ja_jp/developer/world" },
                    { text: "モバイル開発", link: "/ja_jp/developer/mobile" },
                ],
            },
            {
                text: "プラグイン開発",
                items: [
                    {
                        text: "はじめに",
                        link: "/ja_jp/plugin-dev/introduction",
                    },
                    {
                        text: "Bukkit からの移行",
                        collapsed: true,
                        items: [
                            {
                                text: "概要",
                                link: "/ja_jp/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "コマンド",
                                link: "/ja_jp/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "インベントリ & GUI",
                                link: "/ja_jp/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "設定とデータ",
                                link: "/ja_jp/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "プロジェクトの作成",
                                link: "/ja_jp/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "基本ロジック",
                                link: "/ja_jp/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/rust/events",
                            },
                            {
                                text: "コマンド",
                                items: [
                                    {
                                        text: "最初のコマンド",
                                        link: "/ja_jp/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "じゃんけん",
                                        link: "/ja_jp/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "タスクのスケジューリング",
                                link: "/ja_jp/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "ライセンスとアップデート",
                                link: "/ja_jp/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/java/quick-start",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/python/quick-start",
                            },
                            {
                                text: "基本ロジック",
                                link: "/ja_jp/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/python/first-command",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/c/quick-start",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/go/quick-start",
                            },
                            {
                                text: "基本ロジック",
                                link: "/ja_jp/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API 概要",
                                link: "/ja_jp/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "コールバックリファレンス",
                                link: "/ja_jp/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "インターフェースマップ",
                                link: "/ja_jp/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "タスク",
                                link: "/ja_jp/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/kotlin/events",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "プラグイン API v0.1 から v0.2 への移行",
                                link: "/ja_jp/plugin-dev/zig/migration",
                            },
                            {
                                text: "同期呼び出しと非同期呼び出し",
                                link: "/ja_jp/plugin-dev/zig/async",
                            },
                            {
                                text: "プラグインの実行の仕組み",
                                link: "/ja_jp/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/ja_jp/plugin-dev/zig/gametest",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/zig/events",
                            },
                            {
                                text: "コマンド",
                                link: "/ja_jp/plugin-dev/zig/commands",
                            },
                            {
                                text: "テキスト",
                                link: "/ja_jp/plugin-dev/zig/text",
                            },
                            {
                                text: "メニュー",
                                link: "/ja_jp/plugin-dev/zig/menus",
                            },
                            {
                                text: "チャットでの質問",
                                link: "/ja_jp/plugin-dev/zig/prompts",
                            },
                            {
                                text: "アイテム",
                                link: "/ja_jp/plugin-dev/zig/items",
                            },
                            {
                                text: "タスクの予約",
                                link: "/ja_jp/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "ファイルと設定",
                                link: "/ja_jp/plugin-dev/zig/files",
                            },
                            {
                                text: "プレイヤーデータ",
                                link: "/ja_jp/plugin-dev/zig/player-data",
                            },
                            {
                                text: "ネットワーク",
                                link: "/ja_jp/plugin-dev/zig/networking",
                            },
                            {
                                text: "ハンドルとメモリ",
                                link: "/ja_jp/plugin-dev/zig/memory",
                            },
                            {
                                text: "変更履歴",
                                link: "/ja_jp/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "クイックスタート",
                                link: "/ja_jp/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "基本ロジック",
                                link: "/ja_jp/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "最初のコマンド",
                                link: "/ja_jp/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "イベント",
                                link: "/ja_jp/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "トラブルシューティング",
                items: [
                    {
                        text: "よくある問題",
                        link: "/ja_jp/troubleshooting/common_issues",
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
            message: "MIT ライセンスの下でリリースされています。",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "GitHub でこのページを編集",
        },
        lastUpdated: {
            text: "最終更新日",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
