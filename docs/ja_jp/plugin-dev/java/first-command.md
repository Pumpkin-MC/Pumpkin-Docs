# 最初のコマンドを作成する

このガイドでは、[クイックスタート](./quick-start)のプラグインに、Brigadier 形式のチェーンを使用して `/hello` コマンド（`/hello world` サブコマンド付き）を登録します。

```java [src/main/java/example/ExamplePlugin.java]
package example;

import java.util.ArrayList;
import java.util.List;
import org.pumpkinmc.api.PumpkinPlugin;
import wit.exports.pumpkin.plugin.Metadata;
import wit.imports.pumpkin.plugin.Command;
import wit.imports.pumpkin.plugin.Common;
import wit.imports.pumpkin.plugin.Context;
import wit.imports.pumpkin.plugin.Logging;
import wit.imports.pumpkin.plugin.Permission;
import wit.imports.pumpkin.plugin.Text;
import wit.worlds.Plugin;

public class ExamplePlugin extends PumpkinPlugin {
    private static final String HELLO_PERMISSION = "my-java-plugin:command.hello";

    @Override
    public Metadata.PluginMetadata metadata() {
        return new Metadata.PluginMetadata(
            "my-java-plugin",
            "0.2.0",
            new ArrayList<>(List.of("Your name")),
            "A Java plugin with a /hello command",
            new ArrayList<>(),
            new ArrayList<>()
        );
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onLoad(Context.Context_ context) {
        Plugin.Result<Plugin.Tuple0, String> permResult = context.registerPermission(
            new Permission.Permission_(
                HELLO_PERMISSION,
                "Allows running the /hello command",
                Permission.PermissionDefault.allow(),
                new ArrayList<>()
            )
        );
        if (permResult.tag == Plugin.Result.ERR) {
            return err("Failed to register permission: " + permResult.getErr());
        }

        Command.Command_ command = execute(
            Command.Command_.constructor(new ArrayList<>(List.of("hello")), "Says hello from Java")
                .then(execute(
                    Command.CommandNode.literal("world"),
                    (sender, server, args) -> {
                        sender.sendMessage(
                            Text.TextComponent.text("Hello World from Java!")
                                .colorNamed(Common.NamedColor.GREEN)
                                .bold(true)
                        );
                        return Plugin.Result.ok(1);
                    }
                )),
            (sender, server, args) -> {
                sender.sendMessage(Text.TextComponent.text("Hello from Java, " + sender.getName() + "!"));
                return Plugin.Result.ok(1);
            }
        );
        context.registerCommand(command, HELLO_PERMISSION);

        Logging.log(Logging.Level.INFO, "Registered /hello command!");
        return ok();
    }
}
```

## 仕組み

1. **権限の登録**: 権限ノードは、プラグインの `metadata().name` を名前空間として使用する必要があります（例: `my-java-plugin:command.hello`）。`Permission.PermissionDefault.allow()` を設定すると、プレイヤーとコンソールがデフォルトで `/hello` を実行できるようになります。
2. **Brigadier 形式のチェーン**: `Command.Command_`、`Command.CommandNode`、`Text.TextComponent` はチェーン可能なメソッド付きで生成されるため、`.then(...)`、`.colorNamed(...)`、`.bold(...)` を WIT 型に対して直接チェーンできます。
3. **ラムダハンドラー**: `execute(...)`（引数補完用の `suggest(...)` も同様）はハンドラー ID を自動的に割り当て、`PumpkinPlugin.handleCommand(...)` で受信呼び出しをディスパッチするため、ハンドラー ID の管理や `handleCommand` の手動オーバーライドは不要です。

`./gradlew build` でプラグインをビルドし、`build/my-java-plugin.wasm` を Pumpkin サーバーの `plugins/` フォルダーにコピーして、サーバーコンソールで `hello` または `hello world` を実行します（ゲーム内では `/hello`）。
