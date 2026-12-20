# 最初のコマンドを作成する

Pumpkin で C# を使用してカスタムコマンドを登録すると、強力な型付けとクリーンな構造が得られます。

---

## 1. クイック例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を送信する、完全な C# プラグインファイル（`MyPlugin.cs`）の例です。

```csharp [MyPlugin.cs]
using PluginWorld;
using PluginWorld.wit.Exports.pumpkin.plugin.v0_1_0;
using PluginWorld.wit.Imports.pumpkin.plugin.v0_1_0;

namespace MyPumpkinPlugin;

public class MyPlugin : IPluginWorldExports, IMetadataExports
{
    public static void InitPlugin() { }

    public static void OnLoad(IContextImports.Context context)
    {
        // 1. Register permission node
        var perm = new IPermissionImports.Permission(
            "my_csharp_plugin:hello",
            "Allows executing the /hello command",
            IPermissionImports.PermissionDefault.Allow,
            []
        );
        IContextImports.RegisterPermission(context, perm);

        // 2. Build and register command tree
        var command = ICommandImports.Command.New(["hello", "hi"], "Greets the player");
        IContextImports.RegisterCommand(context, command, "my_csharp_plugin:hello");
    }

    public static void OnUnload(IContextImports.Context context) { }

    public static IEventImports.Event HandleEvent(uint eventId, IServerImports.Server server, IEventImports.Event @event)
    {
        return @event;
    }

    public static int HandleCommand(uint commandId, ICommandImports.CommandSender sender, IServerImports.Server server, ICommandImports.ConsumedArgs args)
    {
        ICommandImports.SendMessage(sender, "Hello from C# Plugin!");
        return 1;
    }

    public static void HandleTask(uint handlerId, IServerImports.Server server) { }

    public static IMetadataExports.PluginMetadata Metadata()
    {
        return new IMetadataExports.PluginMetadata(
            "my_csharp_plugin",
            "0.1.0",
            "My first Pumpkin C# plugin",
            ["Developer"],
            []
        );
    }
}
```

---

## 2. ゲーム内プレビュー

登録されると、コマンドは Minecraft 内でクライアント側の自動補完、構文検証、色付けを自動的に取得します:

<img src="/assets/first_command_preview.png" alt="ゲーム内コマンド自動補完プレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限ノードを定義する
`IPermissionImports.Permission` レコードを構築し、`IContextImports.RegisterPermission` で登録します:
```csharp
var perm = new IPermissionImports.Permission(
    "my_csharp_plugin:hello",
    "Allows executing the /hello command",
    IPermissionImports.PermissionDefault.Allow,
    []
);
IContextImports.RegisterPermission(context, perm);
```

### ステップ 2: コマンドツリーを構築する
プライマリ名と説明を指定してコマンドをインスタンス化します:
```csharp
var command = ICommandImports.Command.New(["hello", "hi"], "Greets the player");
```

### ステップ 3: 登録して処理する
`IContextImports.RegisterCommand` でコマンドを登録し、`HandleCommand` 内で受信した実行を処理します:
```csharp
IContextImports.RegisterCommand(context, command, "my_csharp_plugin:hello");
```

:::

---

## 次のステップ

- `.csproj` を設定して WebAssembly 出力をビルドするには、[C# クイックスタートガイド](./quick-start)に従ってください。
