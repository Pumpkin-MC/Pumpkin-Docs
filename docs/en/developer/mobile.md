# Pumpkin Development on Mobile

You can edit Pumpkin's source code on a mobile device.
This page was written on Android using Helix.

Start by installing a terminal app.
[Termux](https://github.com/termux/termux-app/releases) is a stable, open-source option.
Download the APK for your device's architecture and install Termux.

Install the basic tools, including the Helix editor.

```bash
  pkg update && pkg upgrade
  pkg install build-essential git rust rust-analyzer taplo helix helix-grammar nodejs
```

To contribute changes, install the GitHub CLI.

```bash
  pkg install gh
```

You can also install the fish shell for a more interactive alternative to Bash.

```bash
  pkg install fish
  chsh -s fish
```

Configure your development environment before cloning the repository.
If you plan to contribute, sign in to GitHub.

```bash
  gh auth login
```

Configure Git with your preferred editor, such as Vim, and update your credentials.

Clone the Pumpkin repository. To keep your projects together, you can create a directory first with `mkdir proj`.

```bash
  git clone --branch 0.3.0+26.4-26.70 https://github.com/Pumpkin-MC/Pumpkin.git
```

To contribute changes, fork the repository and replace `Pumpkin-MC` in the clone command with your GitHub username.

Your development environment is ready.

## FAQ

### How Do I Use the Text Editor?

Type `hx <path>`.

### How Do I Navigate the Project?

Navigate the filesystem with `ls`, `cd`, and other shell commands.
Run `hx <dir>` to browse a directory when Helix starts.

### How Do I Type in the Editor?

In normal mode, press `i`.

### How Do I Exit the Editor?

Press Esc, then type `:q!` to quit without saving or `:wq` to save and quit.

### Where Can I Learn How to Use This Editor?

Run `hx --tutor` or visit the official Helix website.

### Why Not Use VS Code?

1) VS Code can be difficult to set up on mobile devices, and the web version has limited functionality.
2) rust-analyzer does not work in this setup. An emulator may help, but it can slow down compilation.
3) A mouse makes VS Code easier to use. Helix only requires a keyboard.
4) VS Code can run slowly on some devices.

### How Can I Make Typing Easier?

A basic Bluetooth keyboard can make editing easier.
