# Quick Start

The [Pumpkin Java Gradle plugin](https://github.com/Pumpkin-MC/pumpkin-api-java) builds a Java plugin as a WebAssembly component using TeaVM (`wasm-gc`). It uses the [Java API](https://central.sonatype.com/artifact/org.pumpkinmc/pumpkin-api-java) published on Maven Central.

## Prerequisites

- JDK 17 or later
- A Gradle project (Gradle 8.x or 9.x)

The API artifact includes the generated WIT bindings and the `PumpkinPlugin` base class. Plugin builds do not require Rust, `wit-bindgen`, or `wasm-tools`; the Gradle plugin compiles your Java bytecode with TeaVM and downloads `wit-bindgen-java` automatically to package the `.wasm` component.

## Create a plugin project

Create a Gradle Kotlin DSL project named `my-java-plugin`. In `settings.gradle.kts`, resolve plugins from the Gradle Plugin Portal and Maven Central:

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-java-plugin"
```

In `build.gradle.kts`, apply the `java` plugin and the `org.pumpkinmc.plugin.java` Gradle plugin:

```kotlin [build.gradle.kts]
plugins {
    java
    id("org.pumpkinmc.plugin.java") version "0.2.0"
}

repositories {
    mavenCentral()
}

tasks.withType<JavaCompile>().configureEach {
    options.release.set(17)
}

pumpkin {
    apiVersion.set("0.2.0")
    pluginClass.set("example.ExamplePlugin")
}
```

`apiVersion` selects the `org.pumpkinmc:pumpkin-api-java` release from Maven Central. The Gradle plugin adds the API dependency automatically, generates the WebAssembly bootstrap for `pluginClass`, compiles the bytecode with TeaVM, and outputs a validated WebAssembly component.

## Write the plugin

Create `src/main/java/example/ExamplePlugin.java`. Your plugin class must extend `PumpkinPlugin` and have a public no-argument constructor. If you change the package or class name, update `pumpkin.pluginClass` in `build.gradle.kts`.

```java [src/main/java/example/ExamplePlugin.java]
package example;

import java.util.ArrayList;
import java.util.List;
import org.pumpkinmc.api.PumpkinPlugin;
import wit.exports.pumpkin.plugin.Metadata;
import wit.imports.pumpkin.plugin.Context;
import wit.imports.pumpkin.plugin.Logging;
import wit.worlds.Plugin;

public class ExamplePlugin extends PumpkinPlugin {
    @Override
    public Metadata.PluginMetadata metadata() {
        return new Metadata.PluginMetadata(
            "my-java-plugin",
            "0.1.0",
            new ArrayList<>(List.of("Your name")),
            "My first Java plugin",
            new ArrayList<>(),
            new ArrayList<>()
        );
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onLoad(Context.Context_ context) {
        Logging.log(Logging.Level.INFO, "Hello from Java!");
        return ok();
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onUnload(Context.Context_ context) {
        Logging.log(Logging.Level.INFO, "Goodbye from Java!");
        return ok();
    }
}
```

## Build and load

From your plugin project directory:

```sh
./gradlew build
```

The validated WebAssembly component is written to `build/my-java-plugin.wasm`. Copy it to your Pumpkin server's `plugins/` directory and start the server.

Continue with [Creating Your First Command](./first-command) to register a `/hello` command in Java, or browse the [`pumpkin-api-java` repository](https://github.com/Pumpkin-MC/pumpkin-api-java) for source code and examples.

## Troubleshooting

- **Gradle plugin not found**: Make sure `mavenCentral()` is listed under `pluginManagement.repositories` in `settings.gradle.kts`, since `org.pumpkinmc.plugin.java` is published to Maven Central.
- **API dependency not found**: Make sure `mavenCentral()` is present under `repositories` in `build.gradle.kts` and that `pumpkin.apiVersion` matches a published release.
- **Unsupported class file version**: Ensure `options.release.set(17)` is configured on `JavaCompile` so any JDK 17+ produces JDK 17 bytecode compatible with TeaVM.
