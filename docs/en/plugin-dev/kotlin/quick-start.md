# Quick Start

Build the [Kotlin SDK](https://github.com/Pumpkin-MC/pumpkin-api-kt/tree/06771256e0f848fa6ea547922ade39c26ce9b2b7) locally with the [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2) definitions from Pumpkin 0.3.0.

## Prepare the Kotlin SDK

Use JDK 17 or later, Rust, Git, a shell with `sed` and a plugin project with a Gradle 9.x wrapper. Pin the WIT submodule to the server revision and update the version in the binding generator’s sync filters before publishing the API and Gradle plugin to your local Maven repository. The local version `0.2.0-local` keeps these artifacts separate from other SDK builds.

```sh
git clone https://github.com/Pumpkin-MC/pumpkin-api-kt.git
cd pumpkin-api-kt
git checkout 06771256e0f848fa6ea547922ade39c26ce9b2b7
git submodule update --init wit
git -C wit checkout 6b557513c0804135620e49335b9a092f40a90c58
grep '^package ' wit/v0.2/plugin.wit
# package pumpkin:plugin@0.2.0;
sed 's/@0\.2\.[0-9][0-9]*#/@0.2.0#/g' api/build.gradle.kts > api/build.gradle.kts.tmp
mv api/build.gradle.kts.tmp api/build.gradle.kts
./gradlew -PpumpkinApiVersion=0.2.0-local :api:publishToMavenLocal :gradle-plugin:publishToMavenLocal
cd ..
```

## Create a Plugin Project

In your own project, put `mavenLocal()` first in both repository lists.

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        mavenLocal()
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-kotlin-plugin"
```

In `build.gradle.kts`, apply Kotlin Multiplatform and the Pumpkin Gradle plugin:

```kotlin [build.gradle.kts]
import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

plugins {
    kotlin("multiplatform") version "2.5.0"
    id("org.pumpkinmc.plugin") version "0.2.0-local"
}

repositories {
    mavenLocal()
    mavenCentral()
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmWasi {
        wasmtime()
        binaries.executable()
    }
}

pumpkin {
    apiVersion.set("0.2.0-local")
    pluginClass.set("example.ExamplePlugin")
}
```

`apiVersion` selects the Kotlin API. The Gradle plugin adds the generated sources to the Wasm target and creates the bootstrap. Keep the constructor and `metadata()` free of host calls.

The generated WIT bindings can exceed the Kotlin compiler’s default heap. In your plugin project, give the Kotlin daemon up to 2 GiB, as the SDK does.

```properties [gradle.properties]
kotlin.daemon.jvmargs=-Xmx2g
```

## Write the Plugin

Create `src/wasmWasiMain/kotlin/example/ExamplePlugin.kt`. The configured class must extend `PumpkinPlugin` and have a no-argument constructor. If you change its package or class name, update `pumpkin.pluginClass` in `build.gradle.kts`.

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin
import org.pumpkinmc.api.Logging

class ExamplePlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "my-kotlin-plugin",
        version = "0.1.0",
        authors = listOf("Your name"),
        description = "My first Kotlin plugin",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> {
        Logging.log(Logging.Level.INFO, "Hello from Kotlin!")
        return Result.success(Unit)
    }
}
```

The API implements the WIT export bridge. The Gradle plugin uses `pumpkin.pluginClass` to generate the bootstrap, so the plugin needs no `main()` function or manual registration.

## Build and Load

From your plugin project:

```sh
./gradlew build
wasm-tools component wit build/my-kotlin-plugin.wasm
```

Use [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) to confirm that the output includes `export pumpkin:plugin/metadata@0.2.0`.

The component is written to `build/my-kotlin-plugin.wasm`. Copy it to your Pumpkin server's `plugins/` directory and start the server.

See the [API overview](./api-overview) for the Kotlin layer and the [WIT definitions](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2) for types and operations. The [events](./events), [tasks](./tasks), and [command](./first-command) guides have examples.

## Troubleshooting

If Gradle cannot resolve a package, check that both local publications succeeded and both repository lists include `mavenLocal()`. Run `./gradlew build --refresh-dependencies` after republishing.

Errors such as `type-checking export func`, `no export ... found`, or a missing `pumpkin:plugin/...` import often mean the plugin and server were built against different WIT definitions. Choose an API release compatible with your server and rebuild the component.
