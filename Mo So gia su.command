#!/bin/bash
# Nhấp đúp tệp này trong Finder để mở Sổ gia sư (macOS).
# Đóng app: nhấn Ctrl+C trong cửa sổ Terminal này hoặc đóng cửa sổ.
cd "$(dirname "$0")" || exit 1

# Finder không nạp cấu hình shell nên PATH có thể thiếu Node: thử các chỗ cài phổ biến.
if ! command -v node >/dev/null 2>&1; then
  export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$PATH"
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
  command -v fnm >/dev/null 2>&1 && eval "$(fnm env)"
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[Sổ gia sư] LỖI: Chưa cài Node.js. Tải bản LTS (22.13 trở lên) tại https://nodejs.org rồi mở lại."
  read -r -p "Nhấn Enter để đóng…"
  exit 1
fi

node scripts/open.mjs
status=$?
if [ $status -ne 0 ]; then
  read -r -p "Nhấn Enter để đóng…"
fi
exit $status
