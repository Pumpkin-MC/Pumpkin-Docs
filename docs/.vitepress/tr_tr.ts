import { defineConfig } from "vitepress";

export const trTR = defineConfig({
    lang: "tr-TR",
    description: "Rust ile yazılmış yüksek performanslı Minecraft sunucu yazılımı",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                translations: {
                    button: { buttonText: "Ara", buttonAriaLabel: "Ara" },
                    modal: {
                        displayDetails: "Ayrıntılı listeyi göster",
                        resetButtonTitle: "Aramayı sıfırla",
                        backButtonTitle: "Aramayı kapat",
                        noResultsText: "Sonuç bulunamadı:",
                        footer: {
                            selectText: "seçmek için",
                            selectKeyAriaLabel: "enter",
                            navigateText: "gezinmek için",
                            navigateUpKeyAriaLabel: "yukarı ok",
                            navigateDownKeyAriaLabel: "aşağı ok",
                            closeText: "kapatmak için",
                            closeKeyAriaLabel: "escape"
                        }
                    }
                },
            },
        },
        nav: [
            {
                text: "Benchmarks",
                link: "/tr_tr/about/benchmarks",
            },
            {
                text: "Yönetim",
                link: "/tr_tr/admin/introduction",
            },
            {
                text: "Geliştiriciler",
                link: "/tr_tr/developer/introduction",
            },
            {
                text: "Eklentiler",
                link: "/tr_tr/plugin-dev/introduction",
            },
            {
                text: "Web Sitesi",
                link: "https://pumpkinmc.org/",
            },
        ],
        sidebar: [
            {
                text: "Hakkında",
                items: [
                    { text: "Benchmarks", link: "/tr_tr/about/benchmarks" },
                    { text: "Yardım & Bağış", link: "/tr_tr/about/helping" },
                ],
            },
            {
                text: "Yönetim",
                collapsed: false,
                items: [
                    { text: "Genel Bakış", link: "/tr_tr/admin/introduction" },
                    { text: "Bukkit'ten Geçiş", link: "/tr_tr/admin/migrating-from-bukkit" },
                    { text: "Startup & World Conversion", link: "/tr_tr/admin/startup-options" },
                    { text: "Sunucu Barındırıcıları Kılavuzu", link: "/tr_tr/admin/server-hosters" },
                    { text: "systemd Service", link: "/tr_tr/admin/systemd-service" },
                    { text: "Vine Behind nginx", link: "/tr_tr/admin/vine-behind-nginx" },
                    { text: "Server Data Files", link: "/tr_tr/admin/data-files" },
                    {
                        text: "Yapılandırma",
                        collapsed: true,
                        items: [
                            { text: "Giriş", link: "/tr_tr/config/introduction" },
                            { text: "Temel", link: "/tr_tr/config/basic" },
                            { text: "Java Edition", link: "/tr_tr/config/java" },
                            { text: "Dünya", link: "/tr_tr/config/world" },
                            { text: "Sohbet & Anti-Spam", link: "/tr_tr/config/chat" },
                            { text: "Komutlar", link: "/tr_tr/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/tr_tr/config/bedrock" },
                            { text: "Proxy", link: "/tr_tr/config/proxy" },
                            { text: "Kimlik Doğrulama", link: "/tr_tr/config/authentication" },
                            { text: "Paket Sınırlayıcı", link: "/tr_tr/config/packet-limiter" },
                            { text: "Sıkıştırma", link: "/tr_tr/config/compression" },
                            { text: "Kaynak Paketi", link: "/tr_tr/config/resource-pack" },
                            { text: "Eklentiler", link: "/tr_tr/config/plugins" },
                            { text: "Sunucu Bağlantıları", link: "/tr_tr/config/server-links" },
                            { text: "Oyuncu Verileri", link: "/tr_tr/config/player-data" },
                            { text: "Update Checker", link: "/tr_tr/config/update-checker" },
                            { text: "Günlük Kaydı (Logging)", link: "/tr_tr/config/logging" },
                            { text: "Query", link: "/tr_tr/config/query" },
                            { text: "Management (MSMP)", link: "/tr_tr/config/management" },
                            { text: "PVP", link: "/tr_tr/config/pvp" },
                            { text: "LAN Yayını", link: "/tr_tr/config/lan-broadcast" },
                            { text: "Telemetry", link: "/tr_tr/config/telemetry" },
                        ],
                    },
                ],
            },
            {
                text: "Geliştiriciler",
                items: [
                    { text: "Giriş", link: "/tr_tr/developer/introduction" },
                    { text: "Katkı Kılavuzu", link: "/tr_tr/developer/contributing" },
                    { text: "Mimari", link: "/tr_tr/developer/architecture" },
                    { text: "Veri Çıkarıcı", link: "/tr_tr/developer/extractor" },
                    { text: "Kod Üretimi", link: "/tr_tr/developer/codegen" },
                    { text: "Sürüm Yükseltme", link: "/tr_tr/developer/porting-versions" },
                    {
                        text: "Ağ İletişimi",
                        collapsed: true,
                        items: [
                            {
                                text: "Giriş",
                                link: "/tr_tr/developer/networking/",
                            },
                            {
                                text: "Meta Veriler & Senkronize Veriler",
                                link: "/tr_tr/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_tr/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Paket Ekleme",
                                        link: "/tr_tr/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Kimlik Doğrulama",
                                        link: "/tr_tr/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_tr/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Paket Ekleme",
                                        link: "/tr_tr/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Kimlik Doğrulama",
                                        link: "/tr_tr/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/tr_tr/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Proxy Yönlendirme",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_tr/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/tr_tr/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/tr_tr/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/tr_tr/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/tr_tr/developer/networking/query",
                            },
                        ],
                    },
                    {
                        text: "Bloklar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_tr/developer/blocks/" },
                            { text: "Blok Ekleme", link: "/tr_tr/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Eşyalar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_tr/developer/items/" },
                            { text: "Eşya Ekleme", link: "/tr_tr/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Varlıklar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış & Hiyerarşi", link: "/tr_tr/developer/entities/" },
                            { text: "Oluşum & Takip", link: "/tr_tr/developer/entities/spawning-and-tracking" },
                            { text: "Yaratık Yapay Zekası & Hedefler", link: "/tr_tr/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Komutlar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış & Dağıtıcı", link: "/tr_tr/developer/commands/" },
                            { text: "Komut Ekleme", link: "/tr_tr/developer/commands/adding-commands" },
                            { text: "Argümanlar & Öneriler", link: "/tr_tr/developer/commands/arguments-and-suggestions" },
                            { text: "Çalıştırma & Bağlam", link: "/tr_tr/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Eklenti Motoru",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_tr/developer/plugins/" },
                            { text: "Eklenti Yükleyici Ekleme", link: "/tr_tr/developer/plugins/loaders" },
                            { text: "WASM İmzalama & Doğrulama", link: "/tr_tr/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "Dünya Motoru", link: "/tr_tr/developer/world" },
                    { text: "Mobil Geliştirme", link: "/tr_tr/developer/mobile" },
                ],
            },
            {
                text: "Eklenti Geliştirme",
                items: [
                    {
                        text: "Giriş",
                        link: "/tr_tr/plugin-dev/introduction",
                    },
                    {
                        text: "Bukkit'ten Geçiş",
                        collapsed: true,
                        items: [
                            {
                                text: "Genel Bakış",
                                link: "/tr_tr/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Komutlar",
                                link: "/tr_tr/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_tr/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Envanterler & Arayüzler",
                                link: "/tr_tr/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Yapılandırma & Veri",
                                link: "/tr_tr/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Proje Oluşturma",
                                link: "/tr_tr/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_tr/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_tr/plugin-dev/rust/events",
                            },
                            {
                                text: "Komutlar",
                                items: [
                                    {
                                        text: "İlk Komut",
                                        link: "/tr_tr/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Taş-Kağıt-Makas",
                                        link: "/tr_tr/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Scheduling Tasks",
                                link: "/tr_tr/plugin-dev/rust/scheduling",
                            },
                            {
                                text: "Lisanslama & Güncellemeler",
                                link: "/tr_tr/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/java/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_tr/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/python/first-command",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_tr/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/c/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_tr/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "API Overview",
                                link: "/tr_tr/plugin-dev/kotlin/api-overview",
                            },
                            {
                                text: "Callback Reference",
                                link: "/tr_tr/plugin-dev/kotlin/callbacks",
                            },
                            {
                                text: "Interface Map",
                                link: "/tr_tr/plugin-dev/kotlin/interfaces",
                            },
                            {
                                text: "Tasks",
                                link: "/tr_tr/plugin-dev/kotlin/tasks",
                            },
                            {
                                text: "Events",
                                link: "/tr_tr/plugin-dev/kotlin/events",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_tr/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "API v0.1’den v0.2’ye geçiş",
                                link: "/tr_tr/plugin-dev/zig/migration",
                            },
                            {
                                text: "Senkron ve asenkron çağrılar",
                                link: "/tr_tr/plugin-dev/zig/async",
                            },
                            {
                                text: "Eklenti nasıl çalışır?",
                                link: "/tr_tr/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/tr_tr/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Olaylar",
                                link: "/tr_tr/plugin-dev/zig/events",
                            },
                            {
                                text: "Komutlar",
                                link: "/tr_tr/plugin-dev/zig/commands",
                            },
                            {
                                text: "Metin",
                                link: "/tr_tr/plugin-dev/zig/text",
                            },
                            {
                                text: "Menüler",
                                link: "/tr_tr/plugin-dev/zig/menus",
                            },
                            {
                                text: "Sohbette soru sorma",
                                link: "/tr_tr/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Eşyalar",
                                link: "/tr_tr/plugin-dev/zig/items",
                            },
                            {
                                text: "Zamanlanmış görevler",
                                link: "/tr_tr/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Dosyalar ve ayarlar",
                                link: "/tr_tr/plugin-dev/zig/files",
                            },
                            {
                                text: "Oyuncu verileri",
                                link: "/tr_tr/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Ağ işlemleri",
                                link: "/tr_tr/plugin-dev/zig/networking",
                            },
                            {
                                text: "Kaynaklar ve bellek",
                                link: "/tr_tr/plugin-dev/zig/memory",
                            },
                            {
                                text: "Sürüm geçmişi",
                                link: "/tr_tr/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_tr/plugin-dev/typescript/quick-start",
                            },
                            {
                                text: "Basic Logic",
                                link: "/tr_tr/plugin-dev/typescript/basic-logic",
                            },
                            {
                                text: "First Command",
                                link: "/tr_tr/plugin-dev/typescript/first-command",
                            },
                            {
                                text: "Events",
                                link: "/tr_tr/plugin-dev/typescript/events",
                            },
                        ],
                    },
                ],
            },
            {
                text: "Sorun Giderme",
                items: [
                    {
                        text: "Yaygın Sorunlar",
                        link: "/tr_tr/troubleshooting/common_issues",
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
            message: "MIT Lisansı altında yayınlandı.",
            copyright: `Copyright © 2024-${new Date().getFullYear()} Aleksandr Medvedev`,
        },
        editLink: {
            pattern:
                "https://github.com/Pumpkin-MC/Pumpkin-Docs/blob/master/docs/:path",
            text: "Bu sayfayı GitHub'da düzenleyin",
        },
        lastUpdated: {
            text: "Son güncelleme",
            formatOptions: {
                dateStyle: "medium",
                timeStyle: "medium",
            },
        },
        outline: "deep",
    },
});
