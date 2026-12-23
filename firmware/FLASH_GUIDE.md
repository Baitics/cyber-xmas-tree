# 🔥 CyberXmasTree V2.1 固件编译与烧录指南（ESP32-C3 SuperMini）

本固件已同时兼容 **Arduino-ESP32 Core 3.x（ESP-IDF 5.x，Arduino IDE 2.x 默认最新版）** 与 **Arduino-ESP32 Core 2.x（ESP-IDF 4.x，PlatformIO 默认版）**，并经 GitHub Actions 云端双环境编译验证。

---

## ⚡ 准备硬件连接（务必注意）

1. 使用 **带数据传输功能的 USB Type-C 数据线**（纯充电线无法识别串口！）直接连接 **ESP32-C3 SuperMini** 与电脑。
2. **首次烧录 / 无法识别串口的必杀技（进入下载模式）**：
   - 按住板载 **`BOOT`（或 `9`）** 键不放 → 短按一次 **`RST`（或 `RESET`）** 键 → 松开 `BOOT` 键。
   - 此时电脑设备管理器会出现一个 `USB JTAG/serial debug unit (COMx)`（macOS 为 `/dev/cu.usbmodem*`，Linux 为 `/dev/ttyACM*`）。
3. **支持裸板先烧录再焊接**：固件在未接 OLED 屏或喇叭时也会安全跳过 OLED 刷新并正常开启 BLE 蓝牙与串口调试，不会卡死。

---

## 方式一：最省事 — 下载云端预编译 `.bin` 直接烧录（免装开发环境）

1. 打开仓库 GitHub 页面 → 顶部 **`Actions`** → 点击最新一次绿色成功的 **`Build ESP32-C3 Firmware`**。
2. 在页面底部 **Artifacts** 下载 `CyberXmasTree-ESP32C3-Firmware.zip`，解压得到：
   - **`CyberXmasTree.ino.merged.bin`**（已合并 Bootloader + 分区表 + 固件，直接从地址 **`0x0`** 烧录即可！）
3. 任意选择一种工具烧录到 `0x0`：
   - **网页免安装烧录（Chrome / Edge）**：打开官方 [Espressif ESP Web Tool](https://espressif.github.io/esptool-js/) → `Connect` 选串口 → Flash Address 填 **`0x0`** → 选择 `CyberXmasTree.ino.merged.bin` → `Program`。
   - **命令行 `esptool` 烧录**：
     ```bash
     pip install esptool
     # Windows (将 COM5 换成实际串口)
     esptool --chip esp32c3 --port COM5 --baud 460800 write_flash 0x0 CyberXmasTree.ino.merged.bin
     # macOS / Linux
     esptool --chip esp32c3 --port /dev/cu.usbmodem1101 --baud 460800 write_flash 0x0 CyberXmasTree.ino.merged.bin
     ```

---

## 方式二：一键脚本编译并烧录（适合开发者 / AI 代理接手）

- **Windows PowerShell**：
  ```powershell
  cd firmware
  .\flash.ps1                  # 自动检测 PlatformIO 或 arduino-cli 并烧录
  .\flash.ps1 -Port COM5       # 指定串口烧录
  .\flash.ps1 -Monitor         # 烧录后直接进入 115200 串口调试终端
  .\flash.ps1 -BuildOnly       # 仅编译验证，不连板子
  ```
- **macOS / Linux**：
  ```bash
  cd firmware
  chmod +x flash.sh
  ./flash.sh                   # 自动检测并烧录
  ./flash.sh /dev/ttyACM0      # 指定串口烧录
  BUILD_ONLY=1 ./flash.sh      # 仅编译验证
  ```

---

## 方式三：Arduino IDE 2.x 图形界面烧录（新手最直观）

1. 安装 [Arduino IDE 2.x](https://www.arduino.cc/en/software)。
2. 添加 ESP32 开发板支持：
   - `文件 -> 首选项 (Preferences)` → **附加开发板管理器网址** 填入：
     `https://espressif.github.io/arduino-esp32/package_esp32_index.json`
   - 左侧 **开发板管理器** 搜索 **`esp32`** → 安装 **`esp32 by Espressif Systems`**（2.x 或 3.x 均可）。
3. 安装 3 个依赖库（左侧 **库管理器** 搜索安装）：
   - `Adafruit NeoPixel`
   - `Adafruit GFX Library`
   - `Adafruit SSD1306`（弹窗提示安装依赖 `Adafruit BusIO` 时点 **Install All**）
4. 打开源码文件：**`firmware/CyberXmasTree/CyberXmasTree.ino`**。
5. 顶部 **`工具 (Tools)`** 菜单**必须**核对以下 3 项关键参数：
   - **开发板 (Board)**：`ESP32C3 Dev Module`
   - **USB CDC On Boot**：**`Enabled`**（不开启将无法看到串口日志！）
   - **Partition Scheme**：**`Huge APP (3MB No OTA/1MB SPIFFS)`**（不选会报 `Sketch too big`！）
   - **端口 (Port)**：选择 ESP32-C3 对应的 COM / usbmodem 端口
6. 点击左上角 **`上传 (→)`**，等待 100% 完成后按一次板载 `RST` 键重启。

---

## 方式四：PlatformIO（VS Code / CLI）

`firmware/platformio.ini` 已配置 `src_dir = CyberXmasTree`，与 Arduino IDE 共用同一份 `.ino` 源码：

```bash
cd firmware
pio run                  # 仅编译
pio run -t upload        # 编译并烧录
pio device monitor       # 打开 115200 串口监视器
```

---

## ✅ 烧录后 30 秒自检清单

1. **上电现象**：
   - 喇叭响起清脆的四音金色八音盒开机琶音（`C5 → E5 → G5 → C6`）。
   - 15 颗 WS2812B 彩灯以「暖金星光」模式点亮。
   - 0.96" OLED 显示边框贺卡：`Merry Christmas! / FOR YOU / * Gold Starlight`。
2. **USB 串口自检（波特率 `115200`）**：
   - 开机输出类似：
     ```text
     === CyberXmasTree V2.1 Status ===
     IDF: 5.x | BLE: CyberXmasTree (Advertising)
     OLED(0x3C): OK | I2S: OK | Effect: 0 (Gold Starlight) | Bri: 90 | Vol: 65%
     ```
   - 在串口监视器直接输入以下指令并回车，可离线测试全部功能：
     - `info` — 打印硬件与蓝牙状态
     - `E:1` — 切换彩虹波浪灯效
     - `N:Alice` / `M:Happy Xmas!` — 修改 OLED 收礼人名字与祝福语（掉电自动保存）
     - `T:0,1` / `T:0,0` — 播放/暂停《Jingle Bells》八音盒
     - `K:880` — 敲响 880Hz 钢片琴音符并点亮对应层彩灯
3. **实体按键检查**：
   - `SW1 (GPIO3)`：短按切换灯效（0~7），长按（>0.65s）开关彩灯。
   - `SW2 (GPIO10)`：短按切换 OLED 页面（贺卡/圣诞树/时钟/音乐/涂鸦），长按播放/暂停并切歌。
4. **Web 蓝牙联动检查**：
   - 用 **Chrome / Edge（电脑或安卓）** 打开 `https://baitics.github.io/cyber-xmas-tree/` → 点击右上角 **`⚡`** 按钮 → 选择 **`CyberXmasTree`** → 配对成功后听到双音提示即连接完成！

---

## 🛠️ 常见问题排查

| 现象 | 原因与解决方法 |
| :--- | :--- |
| 电脑完全不认串口 | 更换**带数据线芯**的 Type-C 线；或按住 `BOOT` 再短按 `RST` 强行进下载模式。 |
| 编译报错 `Sketch too big` | 未修改分区表。Arduino IDE 需选 `Huge APP (3MB No OTA/1MB SPIFFS)`。 |
| 串口打印 `OLED(0x3C): NOT FOUND` | 确认 `0.96"` OLED 排针线序为 `GND-VCC-SCL-SDA`（若买到 `VCC-GND-SCL-SDA` 切勿直插！）；部分屏幕 I2C 地址为 `0x3D`，改固件顶部 `OLED_I2C_ADDR` 即可。 |
| 只有灯亮、喇叭无声 | 检查 `MAX98357A` 模块 `VIN` 接 5V、`SD` 脚悬空或拉高，喇叭线是否插牢；串口发送 `V:85` 和 `K:880` 实测。 |
| 第一颗 LED 乱闪或后排不亮 | 检查 `D1`（SS34/SS14）方向是否焊反（给 LED1 降压至 ~4.55V 匹配 3.3V 数据电平），以及 3535 WS2812B 缺角方向是否按丝印焊接。 |
| iPhone Safari 无法连接蓝牙 | Safari 不支持 Web Bluetooth，iOS 端请使用 **Bluefy** 浏览器打开网页，或使用电脑 Chrome/Edge、安卓 Chrome。 |
