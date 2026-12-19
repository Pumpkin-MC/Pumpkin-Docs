# Quick Start

This guide will help you get started with writing Pumpkin server plugins using Python.

## Installation

Install Python 3.11 or newer, then install the `pumpkin-api-py` library:

```bash
python -m pip install pumpkin-api-py
```

## Creating your first plugin

Create a directory for your plugin. Inside it, create `main.py` with two
functions that log when the server loads and unloads the plugin:

```python [main.py]
from pumpkin_api.simple import INFO, log


def on_load():
    log(INFO, "Hello from Python!")


def on_unload():
    log(INFO, "Goodbye from Python!")
```

In the same directory, create `plugin.toml` to describe your plugin:

```toml [plugin.toml]
name = "hello-python"
version = "0.1.0"
author = "you"
description = "My first Pumpkin plugin."
```

## Building the plugin

From the directory containing `plugin.toml`, run:

```bash
pumpkin-plugin-build
```

Copy the generated `plugin.wasm` into your Pumpkin server's `plugins` directory
and start the server. Look for `Hello from Python!` in the server log.

The build tool looks for `plugin.toml` in the current directory. You can pass a
different metadata file explicitly and use `-o` to name the output:

```bash
pumpkin-plugin-build path/to/plugin.toml -o hello.wasm
```

By default, the build tool uses the `main.py` next to `plugin.toml`. To use a different file, add
`entrypoint = "src/hello.py"` to `plugin.toml`. The path is relative to the
metadata file and must stay within its directory.

See [Basic Logic](./basic-logic) for more about metadata and lifecycle
callbacks, or to use the class-based API.
