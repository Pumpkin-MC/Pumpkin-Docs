# Query

External applications such as server lists and monitoring tools can use the Query protocol to request server status information from Pumpkin.

## Configuration

:::code-group

```toml [pumpkin.toml]
[networking.query]
enabled = false
address = "0.0.0.0:25565"
```

:::

### Configuration Options

- **`enabled`**: Enables or disables the GS4 Query listener (default: `false`).
- **`address`**: Network address and port to bind the Query listener to (default: `"0.0.0.0:25565"`).
