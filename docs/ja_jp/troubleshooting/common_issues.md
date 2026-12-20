# よくある問題

1. ## ユーザー名の検証に失敗

    **問題:** 一部のプレイヤーがサーバーへのログインに問題があり、「Failed to verify username」エラーに遭遇したと報告しています。

    **原因:** これは認証に関連しており、通常は `prevent_proxy_connections` 設定に関係しています。

    **修正:** `pumpkin.toml` の `[networking.java.authentication]` の下にある `prevent_proxy_connections` を無効にしてください。

2. ## 0.0.0.0 を使用して接続できない

    **問題:** 自身のPCでサーバーを実行しているプレイヤーが、`0.0.0.0` または `0.0.0.0:25565` を入力すると接続できません（例: 「Connection refused」エラー）。

    **原因:** `pumpkin.toml` において `0.0.0.0` は、Pumpkin がすべてのローカルネットワークインターフェースでバインドしてリッスンすることを意味するワイルドカードのリッスンアドレスです。これは Minecraft クライアントが接続するための有効な宛先アドレスではありません。

    **修正:**
    - **同じPC**から接続する場合は、Minecraft クライアントで `localhost` または `127.0.0.1` を入力してください。
    - **同じローカルネットワーク（LAN）上の別のデバイス**から接続する場合は、サーバーホストのローカルIPアドレス（例: `192.168.x.x`）を使用してください。
    - **インターネット経由**で接続する場合、他のプレイヤーはあなたのグローバルIPアドレスまたはドメイン名を使用する必要があります（ルーターでポート `25565` を転送してください）。

3. ## 設定値が無効

    **問題:** 起動時に、TOML のエラー行と列を伴う `Invalid setting ...`、または `Falling back to default configuration settings for invalid fields. Valid settings have been retained.` が出力されます。

    **原因:** 設定の型または値が無効です。欠落しているフィールドはデフォルトで埋められ、未知のフィールドは無視されますが、無効な値はデフォルトにフォールバックします。

    **修正:** 報告された行と列のフィールドを修正してください。有効な設定は保持され、無効なフィールドにはデフォルトが使用されます。診断が存在する間は設定ファイルは書き換えられません。ファイルをまったくパースできない場合、Pumpkin は完全なデフォルト設定にフォールバックします。`Java View distance must be at least 2` や `When online mode is enabled, encryption must be enabled` のような検証エラーの場合は、代わりに起動が停止します。

4. ## Java または Bedrock のリスナーのバインドに失敗

    **問題:** 起動時に `Failed to bind the Java listener on 0.0.0.0:25565: ...` または `Failed to bind the Bedrock UDP socket on 0.0.0.0:19132: ...` で失敗します。

    **原因:** 別のプロセスがすでにそのポートを使用しているか、別の Pumpkin インスタンスが実行中であるか、特権ポート（`1024` 未満）にバインドする権限がプロセスにありません。

    **修正:** そのポートを使用しているプロセスを停止するか、`pumpkin.toml` の `networking.java.address` / `networking.bedrock.nethernet.address` を変更してください。`1024` 未満のポートの場合は、必要な権限でサーバーを実行してください。Bedrock は UDP を使用し、Java は TCP を使用します。

5. ## サポートされていないワールドバージョンまたは変換のプロンプト

    **問題:** 起動時に `Unsupported world version!` でワールドが拒否されるか、`This world is from ... and needs converting to ...` と尋ねられます。サーバーが対話的な入力なしで実行されている場合は、`No answer on the console, start the server where you can type to choose` で終了します。

    **原因:** ワールドがより新しい、またはサポートされていないデータバージョンで保存されているか、サポートされている古いバージョンの `.pump` チャンクが含まれていて変換が必要です。変換のプロンプトには標準入力での回答が必要です。

    **修正:** ワールドをバックアップしてから、対話型ターミナルで Pumpkin を起動し、`1`（バックアップして変換）、`2`（バックアップなしで変換）、または `3`（キャンセル）を選択してください。stdin のない systemd やコンテナの場合は、手動で変換を実行するか stdin を接続してください。サポートされているバージョン範囲外のワールドは、先に Minecraft クライアントでアップグレードする必要があります。詳しくは[起動オプションとワールド変換](../admin/startup-options#automatic-world-upgrade)を参照してください。

6. ## 署名されていないプラグインがスキップされる

    **問題:** ログに `Plugin "..." ... is unsigned or invalid and allow_unsigned is disabled in configuration, skipping.` が含まれます。

    **原因:** `[plugins] allow_unsigned = false` が設定されており、`.wasm` プラグインに有効な署名がありません。

    **修正:** 署名済みのプラグインを使用するか、`[plugins]` の下で `allow_unsigned = true` を設定して（または `[plugins.overrides.<plugin_name>]` の下でプラグインごとに）署名されていないプラグインを許可してください。詳しくは[プラグイン設定](../config/plugins)を参照してください。
