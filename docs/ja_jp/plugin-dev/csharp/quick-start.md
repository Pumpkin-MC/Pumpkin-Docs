# クイックスタート

このガイドでは、C# を使用して Pumpkin サーバープラグインを書き始める方法を説明します。

## 前提条件

開始する前に、以下がインストールされていることを確認してください:
- [.NET 10.0](https://dotnet.microsoft.com/download/dotnet/10.0) 以降。
- [WebAssembly ワークロード](https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/webassembly-overview): WASI ワークロードのインストールが必要な場合があります:
  ```bash
  dotnet workload install wasi-experimental
  ```

## プロジェクトのセットアップ

まず、新しいクラスライブラリプロジェクトを作成します:

```bash
dotnet new classlib -n MyPumpkinPlugin
cd MyPumpkinPlugin
```

プロジェクトルートに、実験的な .NET フィードを含めるための `NuGet.Config` ファイルを作成します:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <add key="dotnet-experimental" value="https://pkgs.dev.azure.com/dnceng/public/_packaging/dotnet-experimental/nuget/v3/index.json" />
  </packageSources>
</configuration>
```

Pumpkin API と WebAssembly SDK を追加します:

```bash
dotnet add package PumpkinMC.PumpkinApi
dotnet add package ByteCodeAlliance.Componentize.DotNet.Wasm.SDK --prerelease
```

`.csproj` ファイルを編集して `wasi-wasm` をターゲットにし、.NET 10.0 を使用します:

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <RuntimeIdentifier>wasi-wasm</RuntimeIdentifier>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="ByteCodeAlliance.Componentize.DotNet.Wasm.SDK" Version="*-*" />
    <PackageReference Include="PumpkinMC.PumpkinApi" Version="*" />
  </ItemGroup>

</Project>
```

## 最初のプラグインを作成する

`Class1.cs` の内容を次のコードに置き換えます（または新しいファイル `MyPlugin.cs` を作成します）:

```csharp
using PluginWorld;
using PluginWorld.wit.Exports.pumpkin.plugin.v0_1_0;
using PluginWorld.wit.Imports.pumpkin.plugin.v0_1_0;

namespace MyPumpkinPlugin;

public class MyPlugin : IPluginWorldExports, IMetadataExports
{
    public static void InitPlugin() { }

    public static void OnLoad(IContextImports.Context context)
    {
        ILoggingImports.Log(ILoggingImports.Level.Info, "C# plugin loaded!");
    }

    public static void OnUnload(IContextImports.Context context) { }

    public static IEventImports.Event HandleEvent(uint eventId, IServerImports.Server server, IEventImports.Event @event)
    {
        return @event;
    }

    public static int HandleCommand(uint commandId, ICommandImports.CommandSender sender, IServerImports.Server server, ICommandImports.ConsumedArgs args)
    {
        return 0;
    }

    public static void HandleTask(uint handlerId, IServerImports.Server server) { }

    public static IMetadataExports.PluginMetadata Metadata()
    {
        return new IMetadataExports.PluginMetadata(
            "my-csharp-plugin",
            "0.1.0",
            "An example C# plugin.",
            ["YourName"],
            []
        );
    }
}
```

## プラグインをビルドする

プラグインを WebAssembly コンポーネントにビルドするには:

```bash
dotnet build -c Release
```

コンパイルされた `.wasm` ファイルは `bin/Release/net10.0/wasi-wasm/publish/` に配置されます。このファイルを Pumpkin サーバーの `plugins` フォルダーに配置できます。
