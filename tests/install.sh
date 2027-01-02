#!/bin/sh
# Exercise the installer without downloading or running a release.
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME="$tmp/home" PATH="$tmp:$PATH" releases="$tmp"
cat > "$tmp/curl" <<'STUB'
#!/bin/sh
for arg do
    case "$arg" in
        https://github.com/satyakwok/runut/releases/latest/download/*) cat "$releases/${arg##*/}"; exit ;;
    esac
done
exit 1
STUB
printf '#!/bin/sh\necho "$machine"\n' > "$tmp/uname"
chmod +x "$tmp/curl" "$tmp/uname"

for arch in x86_64 arm64; do
    name=runut-1.2.3-linux-$arch
    mkdir "$tmp/$name"
    echo "$arch" > "$tmp/$name/runut"
    (cd "$tmp" && tar -czf "$name.tar.gz" "$name" && sha256sum "$name.tar.gz" >> SHA256SUMS.txt)
done

export machine="Linux x86_64"
sh install.sh
bin="$HOME/.local/bin/runut"
test -x "$bin"
test "$(cat "$bin")" = x86_64
machine="Linux aarch64" sh install.sh
test "$(cat "$bin")" = arm64
echo bad >> "$tmp/runut-1.2.3-linux-x86_64.tar.gz"
if sh install.sh; then exit 1; fi
if machine="Darwin arm64" sh install.sh; then exit 1; fi
test "$(cat "$bin")" = arm64
