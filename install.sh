#!/bin/sh
# Install the latest runut release into ~/.local/bin on Linux.
# Usage: sh install.sh   (no sudo; the program is never run here)
set -eu
: "${HOME:?Set HOME before installing runut}"

base=https://github.com/satyakwok/runut/releases/latest/download

die() {
    echo "install.sh: $*" >&2
    exit 1
}

case $(uname -sm) in
    "Linux x86_64") arch=x86_64 ;;
    "Linux aarch64" | "Linux arm64") arch=arm64 ;;
    *) die "unsupported system: $(uname -sm); Linux x86_64 or arm64 only" ;;
esac

mkdir -p "$HOME/.local/bin"
tmp=$(mktemp -d "$HOME/.local/bin/.runut-install.XXXXXX") || die "cannot create a temporary directory"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL "$base/SHA256SUMS.txt" > "$tmp/SHA256SUMS.txt" || die "cannot download SHA256SUMS.txt"

# Exactly one line must name the Linux archive for this architecture.
re="^runut-[0-9]+[.][0-9]+[.][0-9]+-linux-$arch[.]tar[.]gz\$"
awk -v re="$re" 'NF == 2 && $2 ~ re { print; n++ } END { if (n != 1) exit 1 }' \
    "$tmp/SHA256SUMS.txt" > "$tmp/check" || die "expected one archive for linux $arch in SHA256SUMS.txt"
read -r _ asset < "$tmp/check"

curl -fsSL "$base/$asset" > "$tmp/$asset" || die "cannot download $asset"
(cd "$tmp" && sha256sum -c check) || die "checksum failed for $asset"

name=${asset%.tar.gz}
tar -xzOf "$tmp/$asset" "$name/runut" > "$tmp/runut"
[ -s "$tmp/runut" ] || die "empty program in $asset"
chmod 755 "$tmp/runut"
mv -fT "$tmp/runut" "$HOME/.local/bin/runut"

echo "Installed $HOME/.local/bin/runut"
case ":$PATH:" in
    *":$HOME/.local/bin:"*) ;;
    *) echo "Add ~/.local/bin to your PATH to run 'runut' by name." ;;
esac
