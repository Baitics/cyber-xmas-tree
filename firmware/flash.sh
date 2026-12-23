#!/usr/bin/env bash
# CyberXmasTree V2.1 — macOS / Linux 一键编译与烧录脚本 (ESP32-C3 SuperMini)
# 用法:
#   ./flash.sh                  # 自动检测工具与串口并编译烧录
#   ./flash.sh /dev/ttyACM0     # 指定串口烧录
#   BUILD_ONLY=1 ./flash.sh     # 仅编译验证，不烧录

set -euo pipefail

FIRMWARE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKETCH_DIR="$FIRMWARE_DIR/CyberXmasTree"
FQBN="esp32:esp32:esp32c3:CDCOnBoot=cdc,PartitionScheme=huge_app"
PORT="${1:-}"
BUILD_ONLY="${BUILD_ONLY:-0}"

echo "=== CyberXmasTree V2.1 Firmware Builder & Flasher ==="

if command -v pio >/dev/null 2>&1; then
  echo "[Tool] Using PlatformIO ($(command -v pio))"
  cd "$FIRMWARE_DIR"
  if [ "$BUILD_ONLY" = "1" ]; then
    pio run
  elif [ -n "$PORT" ]; then
    pio run -t upload --upload-port "$PORT"
  else
    pio run -t upload
  fi
elif command -v arduino-cli >/dev/null 2>&1; then
  echo "[Tool] Using arduino-cli ($(command -v arduino-cli))"
  arduino-cli config init --overwrite >/dev/null 2>&1 || true
  arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
  if ! arduino-cli core list | grep -q "esp32:esp32"; then
    echo "[Setup] Installing esp32:esp32 core..."
    arduino-cli core update-index
    arduino-cli core install esp32:esp32
  fi
  arduino-cli lib install "Adafruit NeoPixel" "Adafruit GFX Library" "Adafruit SSD1306" >/dev/null
  OUT_DIR="$FIRMWARE_DIR/build"
  arduino-cli compile --fqbn "$FQBN" --output-dir "$OUT_DIR" "$SKETCH_DIR"
  if [ "$BUILD_ONLY" != "1" ]; then
    if [ -z "$PORT" ]; then
      PORT="$(ls /dev/cu.usbmodem* /dev/ttyACM* /dev/ttyUSB* 2>/dev/null | head -n 1 || true)"
    fi
    if [ -z "$PORT" ]; then
      echo "[ERROR] 未检测到 ESP32-C3 串口。请按住 BOOT 再按一次 RESET，然后传入串口路径：./flash.sh /dev/cu.usbmodemXXXX"
      exit 1
    fi
    echo "[Upload] Flashing to $PORT ..."
    arduino-cli upload -p "$PORT" --fqbn "$FQBN" --input-dir "$OUT_DIR" "$SKETCH_DIR"
    echo "[DONE] 烧录完成！重新上电或按 RESET 即可运行。"
  fi
else
  echo "[ERROR] 未检测到 PlatformIO (pio) 或 arduino-cli。"
  echo "  安装方式 1: pip install -U platformio"
  echo "  安装方式 2: brew install arduino-cli  (macOS)"
  echo "  或使用 Arduino IDE 图形界面，详见 firmware/FLASH_GUIDE.md"
  exit 1
fi
