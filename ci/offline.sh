#!/usr/bin/env bash
set -euo pipefail
# Only configure loopback as root. Run the client and tests as the runner.
sudo unshare --net -- sh -ec '
  ip link set lo up
  user=$1
  host=$2
  shift 2
  exec runuser -u "$user" -- env HOST_NET_NS="$host" TZ=Europe/Warsaw MOZ_CRASHREPORTER_DISABLE=1 "$@"
' sh "$(id -un)" "$(readlink /proc/self/ns/net)" "$@"
