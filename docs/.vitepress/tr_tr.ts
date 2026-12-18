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
                text: "Yönetim",
                link: "/tr_TR/admin/introduction",
            },
            {
                text: "Geliştiriciler",
                link: "/tr_TR/developer/introduction",
            },
            {
                text: "Eklentiler",
                link: "/tr_TR/plugin-dev/introduction",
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
                    { text: "Yardım & Bağış", link: "/tr_TR/about/helping" },
                ],
            },
            {
                text: "Yönetim",
                collapsed: false,
                items: [
                    { text: "Genel Bakış", link: "/tr_TR/admin/introduction" },
                    { text: "Bukkit'ten Geçiş", link: "/tr_TR/admin/migrating-from-bukkit" },
                    { text: "Sunucu Barındırıcıları Kılavuzu", link: "/tr_TR/admin/server-hosters" },
                    {
                        text: "Yapılandırma",
                        collapsed: true,
                        items: [
                            { text: "Giriş", link: "/tr_TR/config/introduction" },
                            { text: "Temel", link: "/tr_TR/config/basic" },
                            { text: "Dünya", link: "/tr_TR/config/world" },
                            { text: "Sohbet & Anti-Spam", link: "/tr_TR/config/chat" },
                            { text: "Komutlar", link: "/tr_TR/config/commands" },
                            { text: "Bedrock & NetherNet", link: "/tr_TR/config/bedrock" },
                            { text: "Proxy", link: "/tr_TR/config/proxy" },
                            { text: "Kimlik Doğrulama", link: "/tr_TR/config/authentication" },
                            { text: "Paket Sınırlayıcı", link: "/tr_TR/config/packet-limiter" },
                            { text: "Sıkıştırma", link: "/tr_TR/config/compression" },
                            { text: "Kaynak Paketi", link: "/tr_TR/config/resource-pack" },
                            { text: "Eklentiler", link: "/tr_TR/config/plugins" },
                            { text: "Sunucu Bağlantıları", link: "/tr_TR/config/server-links" },
                            { text: "Oyuncu Verileri", link: "/tr_TR/config/player-data" },
                            { text: "Günlük Kaydı (Logging)", link: "/tr_TR/config/logging" },
                            { text: "Query", link: "/tr_TR/config/query" },
                            { text: "RCON", link: "/tr_TR/config/rcon" },
                            { text: "PVP", link: "/tr_TR/config/pvp" },
                            { text: "LAN Yayını", link: "/tr_TR/config/lan-broadcast" },
                        ],
                    },
                ],
            },
            {
                text: "Geliştiriciler",
                items: [
                    { text: "Giriş", link: "/tr_TR/developer/introduction" },
                    { text: "Katkı Kılavuzu", link: "/tr_TR/developer/contributing" },
                    { text: "Mimari", link: "/tr_TR/developer/architecture" },
                    { text: "Veri Çıkarıcı", link: "/tr_TR/developer/extractor" },
                    { text: "Kod Üretimi", link: "/tr_TR/developer/codegen" },
                    { text: "Sürüm Yükseltme", link: "/tr_TR/developer/porting-versions" },
                    {
                        text: "Ağ İletişimi",
                        collapsed: true,
                        items: [
                            {
                                text: "Giriş",
                                link: "/tr_TR/developer/networking/",
                            },
                            {
                                text: "Meta Veriler & Senkronize Veriler",
                                link: "/tr_TR/developer/networking/metadata",
                            },
                            {
                                text: "Java Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_TR/developer/networking/java/overview",
                                    },
                                    {
                                        text: "Paket Ekleme",
                                        link: "/tr_TR/developer/networking/java/adding-packets",
                                    },
                                    {
                                        text: "Kimlik Doğrulama",
                                        link: "/tr_TR/developer/networking/java/authentication",
                                    },
                                ],
                            },
                            {
                                text: "Bedrock Edition",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_TR/developer/networking/bedrock/overview",
                                    },
                                    {
                                        text: "Paket Ekleme",
                                        link: "/tr_TR/developer/networking/bedrock/adding-packets",
                                    },
                                    {
                                        text: "Kimlik Doğrulama",
                                        link: "/tr_TR/developer/networking/bedrock/authentication",
                                    },
                                    {
                                        text: "NetherNet",
                                        link: "/tr_TR/developer/networking/bedrock/nethernet",
                                    },
                                ],
                            },
                            {
                                text: "Proxy Yönlendirme",
                                collapsed: true,
                                items: [
                                    {
                                        text: "Genel Bakış",
                                        link: "/tr_TR/developer/networking/proxy/",
                                    },
                                    {
                                        text: "BungeeCord",
                                        link: "/tr_TR/developer/networking/proxy/bungeecord",
                                    },
                                    {
                                        text: "Velocity",
                                        link: "/tr_TR/developer/networking/proxy/velocity",
                                    },
                                    {
                                        text: "Vine",
                                        link: "/tr_TR/developer/networking/proxy/vine",
                                    },
                                ],
                            },
                            {
                                text: "Query (GameSpy4)",
                                link: "/tr_TR/developer/networking/query",
                            },
                            {
                                text: "RCON",
                                link: "/tr_TR/developer/networking/rcon",
                            },
                        ],
                    },
                    {
                        text: "Bloklar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_TR/developer/blocks/" },
                            { text: "Blok Ekleme", link: "/tr_TR/developer/blocks/adding-blocks" },
                        ],
                    },
                    {
                        text: "Eşyalar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_TR/developer/items/" },
                            { text: "Eşya Ekleme", link: "/tr_TR/developer/items/adding-items" },
                        ],
                    },
                    {
                        text: "Varlıklar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış & Hiyerarşi", link: "/tr_TR/developer/entities/" },
                            { text: "Oluşum & Takip", link: "/tr_TR/developer/entities/spawning-and-tracking" },
                            { text: "Yaratık Yapay Zekası & Hedefler", link: "/tr_TR/developer/entities/ai-and-mobs" },
                        ],
                    },
                    {
                        text: "Komutlar",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış & Dağıtıcı", link: "/tr_TR/developer/commands/" },
                            { text: "Komut Ekleme", link: "/tr_TR/developer/commands/adding-commands" },
                            { text: "Argümanlar & Öneriler", link: "/tr_TR/developer/commands/arguments-and-suggestions" },
                            { text: "Çalıştırma & Bağlam", link: "/tr_TR/developer/commands/execution-and-context" },
                        ],
                    },
                    {
                        text: "Eklenti Motoru",
                        collapsed: true,
                        items: [
                            { text: "Genel Bakış", link: "/tr_TR/developer/plugins/" },
                            { text: "Eklenti Yükleyici Ekleme", link: "/tr_TR/developer/plugins/loaders" },
                            { text: "WASM İmzalama & Doğrulama", link: "/tr_TR/developer/plugins/wasm-signing" },
                        ],
                    },
                    { text: "Dünya Motoru", link: "/tr_TR/developer/world" },
                    { text: "Mobil Geliştirme", link: "/tr_TR/developer/mobile" },
                ],
            },
            {
                text: "Eklenti Geliştirme",
                items: [
                    {
                        text: "Giriş",
                        link: "/tr_TR/plugin-dev/introduction",
                    },
                    {
                        text: "Bukkit'ten Geçiş",
                        collapsed: true,
                        items: [
                            {
                                text: "Genel Bakış",
                                link: "/tr_TR/plugin-dev/migrating-from-bukkit/",
                            },
                            {
                                text: "Komutlar",
                                link: "/tr_TR/plugin-dev/migrating-from-bukkit/commands",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_TR/plugin-dev/migrating-from-bukkit/events",
                            },
                            {
                                text: "Envanterler & Arayüzler",
                                link: "/tr_TR/plugin-dev/migrating-from-bukkit/inventories",
                            },
                            {
                                text: "Yapılandırma & Veri",
                                link: "/tr_TR/plugin-dev/migrating-from-bukkit/configuration",
                            },
                        ],
                    },
                    {
                        text: "Rust",
                        collapsed: true,
                        items: [
                            {
                                text: "Proje Oluşturma",
                                link: "/tr_TR/plugin-dev/rust/creating-project",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_TR/plugin-dev/rust/basic-logic",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_TR/plugin-dev/rust/events",
                            },
                            {
                                text: "Komutlar",
                                items: [
                                    {
                                        text: "İlk Komut",
                                        link: "/tr_TR/plugin-dev/rust/command/first-command",
                                    },
                                    {
                                        text: "Taş-Kağıt-Makas",
                                        link: "/tr_TR/plugin-dev/rust/command/rock-paper-scissors",
                                    },
                                ],
                            },
                            {
                                text: "Lisanslama & Güncellemeler",
                                link: "/tr_TR/plugin-dev/rust/plugin-utils",
                            },
                        ],
                    },
                    {
                        text: "Java",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/java/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/java/first-command",
                            },
                        ],
                    },
                    {
                        text: "Python",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/python/quick-start",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_TR/plugin-dev/python/basic-logic",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/python/first-command",
                            },
                            {
                                text: "Olaylar (Events)",
                                link: "/tr_TR/plugin-dev/python/events",
                            },
                        ],
                    },
                    {
                        text: "C#",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/csharp/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/csharp/first-command",
                            },
                        ],
                    },
                    {
                        text: "C",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/c/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/c/first-command",
                            },
                        ],
                    },
                    {
                        text: "Go",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/go/quick-start",
                            },
                            {
                                text: "Temel Mantık",
                                link: "/tr_TR/plugin-dev/go/basic-logic",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/go/first-command",
                            },
                        ],
                    },
                    {
                        text: "Kotlin",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/kotlin/quick-start",
                            },
                            {
                                text: "İlk Komut",
                                link: "/tr_TR/plugin-dev/kotlin/first-command",
                            },
                        ],
                    },
                    {
                        text: "D",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/d/quick-start",
                            },
                        ],
                    },
                    {
                        text: "Zig",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/zig/quick-start",
                            },
                            {
                                text: "API v0.1’den v0.2’ye geçiş",
                                link: "/tr_TR/plugin-dev/zig/migration",
                            },
                            {
                                text: "Senkron ve asenkron çağrılar",
                                link: "/tr_TR/plugin-dev/zig/async",
                            },
                            {
                                text: "Eklenti nasıl çalışır?",
                                link: "/tr_TR/plugin-dev/zig/runtime",
                            },
                            {
                                text: "GameTest",
                                link: "/tr_TR/plugin-dev/zig/gametest",
                            },
                            {
                                text: "Olaylar",
                                link: "/tr_TR/plugin-dev/zig/events",
                            },
                            {
                                text: "Komutlar",
                                link: "/tr_TR/plugin-dev/zig/commands",
                            },
                            {
                                text: "Metin",
                                link: "/tr_TR/plugin-dev/zig/text",
                            },
                            {
                                text: "Menüler",
                                link: "/tr_TR/plugin-dev/zig/menus",
                            },
                            {
                                text: "Sohbette soru sorma",
                                link: "/tr_TR/plugin-dev/zig/prompts",
                            },
                            {
                                text: "Eşyalar",
                                link: "/tr_TR/plugin-dev/zig/items",
                            },
                            {
                                text: "Zamanlanmış görevler",
                                link: "/tr_TR/plugin-dev/zig/scheduling",
                            },
                            {
                                text: "Dosyalar ve ayarlar",
                                link: "/tr_TR/plugin-dev/zig/files",
                            },
                            {
                                text: "Oyuncu verileri",
                                link: "/tr_TR/plugin-dev/zig/player-data",
                            },
                            {
                                text: "Ağ işlemleri",
                                link: "/tr_TR/plugin-dev/zig/networking",
                            },
                            {
                                text: "Kaynaklar ve bellek",
                                link: "/tr_TR/plugin-dev/zig/memory",
                            },
                            {
                                text: "Sürüm geçmişi",
                                link: "/tr_TR/plugin-dev/zig/changelog",
                            },
                        ],
                    },
                    {
                        text: "TypeScript",
                        collapsed: true,
                        items: [
                            {
                                text: "Hızlı Başlangıç",
                                link: "/tr_TR/plugin-dev/typescript/quick-start",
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
                        link: "/tr_TR/troubleshooting/common_issues",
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
