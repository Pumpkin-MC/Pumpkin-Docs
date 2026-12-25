import { defineConfig } from "vitepress";
import { deDE } from "./de_de.ts";
import { enUS } from "./en_us.ts";
import { jaJP } from "./ja_jp.ts";
import { nlNL } from "./nl_nl.ts";
import { ptBR } from "./pt_br.ts";
import { trTR } from "./tr_tr.ts";
import { zhCN } from "./zh_cn.ts";
import { zhHK } from "./zh_hk.ts";
import { zhTW } from "./zh_tw.ts";


// https://vitepress.dev/reference/site-config
export default defineConfig({
    title: "Pumpkin Docs",

    themeConfig: {
        siteTitle: "Pumpkin Docs",
        search: {
            provider: "local",
            options: {
                detailedView: true
            }
        }
    },

    cleanUrls: true,
    rewrites: {
        'en_us/:rest*': ':rest*'
    },

    locales: {
        root: {
            label: "English", ...enUS
        },
        nl_nl: {
            label: "Dutch", ...nlNL
        },
        pt_br: {
            label: "Português", ...ptBR
        },
        zh_cn: {
            label: "简体中文", ...zhCN
        },
        zh_tw: {
            label: "繁體中文（台灣）", ...zhTW
        },
        zh_hk: {
            label: "繁體中文（香港）", ...zhHK
        },
        de_de: {
            label: "Deutsch", ...deDE
        },
        tr_tr: {
            label: "Türkçe", ...trTR
        },
        ja_jp: {
            label: "日本語", ...jaJP
        },
    },

    head: [
        ["link", { rel: "shortcut icon", href: "/assets/favicon.ico" }],
        ["link", { rel: "icon", type: "image/png", href: "/assets/favicon-96x96.png", sizes: "96x96" }],
        ["link", { rel: "icon", type: "image/svg+xml", href: "/assets/favicon.svg" }],
        ["link", { rel: "apple-touch-icon", href: "/assets/apple-touch-icon.png", sizes: "180x180" }],
        ["link", { rel: "manifest", href: "/assets/site.webmanifest" }],

        ["link", { rel: "canonical", href: "https://pumpkinmc.org/" }],

        ["meta", { name: "apple-mobile-web-app-title", content: "Pumpkin" }],

        ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
        ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
        ["link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" }],

        ["script", { async: '', src: "https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX" }],
        ['script', {}, `window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('config', 'G-QK7NXQQ2ZP');`]

    ],
});
