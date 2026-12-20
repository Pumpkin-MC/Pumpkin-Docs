# Pumpkin Documentation

This repository contains the multilingual documentation for Pumpkin. The site is built with [VitePress](https://vitepress.dev/). Visit [pumpkinmc.org](https://pumpkinmc.org/) for the project website.

## Languages

Each language lives in its own directory under `docs/`:

| Language | Directory |
| :--- | :--- |
| English | `docs/en_us/` (site root) |
| Simplified Chinese | `docs/zh_cn/` |
| Traditional Chinese (Taiwan) | `docs/zh_tw/` |
| Traditional Chinese (Hong Kong) | `docs/zh_hk/` |
| Japanese | `docs/ja_jp/` |
| German | `docs/de_de/` |
| Dutch | `docs/nl_nl/` |
| Portuguese | `docs/pt_br/` |
| Turkish | `docs/tr_tr/` |

## Development

1. Install [Bun](https://bun.sh)
2. Download dependencies with `bun install`
3. Edit the documentation
4. Build the documentation with `bun run build`
5. Preview the documentation with `bun run preview`

If you wish to see the website change in real-time, run `bun run dev`.

## Related Files

- `docs/.vitepress/`: site and locale configuration
- [CONTRIBUTING.md](CONTRIBUTING.md): contribution guidelines
