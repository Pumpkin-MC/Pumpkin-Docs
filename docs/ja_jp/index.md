# クイックスタート

**現在のステータス:**
プレリリース: 現在開発中で、まだ正式リリースの準備は整っていません。

::: tip ベンチマーク: Pumpkin vs. Paper vs. Folia (MC 26.3)
- **コールドスタートの起動時間:** Pumpkin では **`9.6 ms – 12.9 ms`**、Paper と Folia では **`4,650 ms – 4,905 ms`**（**約 380 倍 – 480 倍高速**）。
- **メモリフットプリント:** アイドル時は **`60 MiB`**、同時プレイヤー 400 – 700 人では **`1.42 GiB – 1.78 GiB`**。Paper と Folia では **`10.8 GiB – 11.7 GiB`**（Aikar's 10G フラグ）。
- **単一リージョンの容量 (20.0 TPS):** 1 コア / 2 vCPU では **`250 players`**（Paper と Folia では `150`）、4 コア / 8 vCPU では **`700+ players`**（300 人で `13.17 ms` MSPT、400 人で `18.89 ms`。Paper と Folia では **`300 players`**）。
- **マルチリージョンの容量 (8 リージョン @ 20.0 TPS):** Pumpkin では **`600 players`**（MSPT `42.79 ms`、RAM `2.05 GiB`）、Paper では **`100 players`**（MSPT `30.10 ms`、RAM `11.26 GiB`）。グローバルワールドティックを統一したまま Paper の **6 倍の容量**を実現します。

再現可能な完全な **[ベンチマーク](/about/benchmarks)** はこちら。
:::

## プレリリースバイナリのダウンロード

ビルド済みバイナリは [プレリリースダウンロードページ](https://pumpkinmc.org/download) からダウンロードできます。

## ソースからビルドする (Rust) {#build-from-source-rust}

Pumpkin をコンパイルするには、[Rust](https://www.rust-lang.org/tools/install) がインストールされていることを確認してください。

1. **リポジトリをクローン** し、ディレクトリに移動します:

```shell
git clone --recurse-submodules https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
```

2. **任意:** 必要に応じて、バニラのワールドを `Pumpkin/` ディレクトリ内に配置できます。ワールドフォルダの名前は `world` にしてください。

3. 実行:

> [!NOTE]
> リリースビルドの大規模な最適化のため、ビルドプロセスには時間がかかる場合があります。

```shell
cargo run --release
```

4. **任意:** CPU 固有の機能を活用してパフォーマンスを最大化するには、`target-cpu=native` Rust コンパイラフラグを設定できます:

```shell
RUSTFLAGS='-C target-cpu=native' cargo run --release
```

> [!NOTE]
> 同じローカルシステム上でセルフホスティングしているサーバーで遊ぶ場合(例えば Linux で Prism Launcher を使ってログインして Minecraft をプレイし、Pumpkin でサーバーをホスティングする場合)、'マルチプレイ' -> 'サーバーを追加' -> 'サーバーアドレス' から "localhost:25565" をサーバーアドレスとして使う必要がある場合があります。ターミナルの run-server 出力にはこのアドレスは表示されないことに注意してください。
```text
localhost:25565
```

## Docker

> [!IMPORTANT]
> Docker のサポートは現時点では実験的なものです。

まだの場合は、[Docker をインストール](https://docs.docker.com/engine/install/) する必要があります。Docker をインストールした後、次のコマンドを実行してサーバーを起動できます:

```shell
docker run --rm \
    -p <exposed_port>:25565  \
    -v <server_data_location>:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:master
```

- `<exposed_port>`: Pumpkin に接続したいポート番号、例えば `25565`。
- `<server_data_location>`: サーバー設定とデータを保存したい場所、例えば `./data`。

### 例

ポート `25565` で Pumpkin を実行し、データを `./data` ディレクトリに保存するには、次のコマンドを実行します:

```shell
docker run --rm \
    -p 25565:25565 \
    -v ./data:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:master
```

## Nix / NixOS

Pumpkin は [nixpkgs](https://github.com/NixOS/nixpkgs) で `pumpkin-mc` パッケージとして利用できます（[@DerGrumpf](https://github.com/DerGrumpf) がメンテナンス）。また、systemd サービスとして実行するための `services.pumpkin-mc` NixOS モジュールも提供されています。

### インストールせずに試す

```shell
nix run nixpkgs#pumpkin-mc
```

### NixOS モジュール {#nixos-module}

`configuration.nix` に以下を追加します:

```nix
services.pumpkin-mc = {
  enable = true;
  openFirewall = true;
};
```

これは Pumpkin を強化された systemd サービス（`DynamicUser`、`ProtectSystem = "strict"`、追加のケイパビリティなし）として `/var/lib/pumpkin-mc` 配下で実行します。このモジュールは、Java/Bedrock/query/プロキシのネットワーキング、ホワイトリスト、ワールドストレージ、ログ、PvP など、`pumpkin.toml` の大部分に対する型付きオプションを公開しており、まだ対応していない項目には自由形式の `settings` オプションがあります。

> [!NOTE]
> Velocity 転送シークレットは Nix ストアに保存されるのではなく、サービス起動時にファイルから読み込まれます（`proxy.velocity.secretFile` 経由）。そのため、`sops-nix` や `agenix` のようなシークレットマネージャーと組み合わせて利用できます。

オプションの完全なリストについては[モジュールのソース](https://github.com/NixOS/nixpkgs/blob/master/nixos/modules/services/games/pumpkin-mc.nix)を参照するか、次を実行してください:

```shell
nixos-option services.pumpkin-mc
```

## テストサーバー

Pumpkin には @kralverde が運用するテストサーバーがあります。Pumpkin の master ブランチの最新コミットで動作しています。

- **IP:** pumpkin.kralverde.dev

**スペック:**

- OS: Debian GNU/Linux bookworm 12.7 x86_64
- カーネル: Linux 6.1.0-21-cloud-amd64
- CPU: Intel Core (Haswell, no TSX) (2) @ 2.40 GHz
- RAM: 4GB DIMM
