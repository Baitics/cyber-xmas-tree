# 🎄 CyberXmasTree — 黑金沉金赛博八音盒圣诞树

一款结合 **黑油 + 24K 沉金手写签名硬件（ESP32-C3 + 15×WS2812B + 0.96" OLED + MAX98357A I2S 八音盒）** 与 **5 套可一键切换的 Web 3D 圣诞世界** 的极客定制礼物项目！

🌐 **在线体验（无需硬件即可沉浸游玩；用 Chrome/Edge 点击右上角 `⚡` 可直连实体树双向同步）**：  
👉 **[https://baitics.github.io/cyber-xmas-tree/](https://baitics.github.io/cyber-xmas-tree/)**

| 快速入口 | 链接 / 文件 |
| :--- | :--- |
| 🤖 **交接给其他 AI / 开发者必读** | **[`AI_HANDOFF.md`](./AI_HANDOFF.md)**（架构、引脚、BLE 协议与直接可复制的 AI 开场 Prompt） |
| 🔥 **ESP32-C3 固件烧录与调试指南** | **[`firmware/FLASH_GUIDE.md`](./firmware/FLASH_GUIDE.md)**（含一键脚本 / Arduino IDE / PlatformIO / 云端预编译 `.bin`） |
| 💻 **固件源码** | [`firmware/CyberXmasTree/CyberXmasTree.ino`](./firmware/CyberXmasTree/CyberXmasTree.ino)（同时兼容 Arduino-ESP32 2.x / 3.x / 4.x） |
| 📐 **嘉立创 EDA 专业版工程源码** | [`hardware/CyberXmasTree_V2_Gold.epro2`](./hardware/CyberXmasTree_V2_Gold.epro2)（完整 V2.3 原理图 + 黑金沉金 PCB，可用嘉立创 EDA 专业版 v3/v4 直接打开修改） |
| 🏭 **嘉立创生产 Gerber & BOM** | [`manufacturing/CyberXmasTree_V2_Gold_Gerber.zip`](./manufacturing/CyberXmasTree_V2_Gold_Gerber.zip) · [`CyberXmasTree_V2_BOM.xlsx`](./manufacturing/CyberXmasTree_V2_BOM.xlsx) |

---

## 🌍 5 套可一键切换的 3D 圣诞世界（支持分享直达链接）

1. **🌲 [松雪小镇 · Pinefall](https://baitics.github.io/cyber-xmas-tree/?world=pinefall)**  
   在「情景」里选择小卡片或按「按曲连播」走过八种风景；点击小火车、雪人、路灯、小狐狸与雪鹿均有独立声光互动；点击广场红邮筒或「写贺卡」可生成包含文字、灯效、手绘颜色与选曲的**可分享圣诞贺卡链接**，并支持中文祝福语栅格化投屏到实体 OLED！
2. **🧊 [体素雪镇 · Winter Voxel Valley](https://baitics.github.io/cyber-xmas-tree/?world=voxel)**  
   MC / Wildvale 同款 16×16 像素图集 + 4 角平滑 AO、河谷小鸭羊群、高架体素电车、支持「第一人称漫游」与点击地面放置太阳灯。
3. **🏔️ [北欧雪国 · Nordic Alpine Diorama](https://baitics.github.io/cyber-xmas-tree/?world=nordic)**  
   蓝调极光雪山峡湾、阿尔卑斯尖顶教堂、半木构木屋、冰湖滑冰场、高架电车与一键昼夜切换。
4. **🏮 [冬夜老街 · Japanese Snow Onsen](https://baitics.github.io/cyber-xmas-tree/?world=onsen)**  
   蒸汽运河河灯、双面暖灯温泉旅馆、朱红太鼓桥与鸟居、黄黑条纹日式平交道口与「跟随江之电」视角。
5. **💎 [水晶音乐盒 · Crystal Snow Globe & PCB](https://baitics.github.io/cyber-xmas-tree/?world=globe)**  
   黑金底座内置弧形蓝宝石 OLED 与背面签名铭牌，支持一键「钢铁侠 2 透视电路 PCB」显现 24K 沉金走线。

---

## ⚡ 快速烧录固件（30 秒上手）

详细图文、排障与免装环境云端 `.bin` 烧录见 **[`firmware/FLASH_GUIDE.md`](./firmware/FLASH_GUIDE.md)**：

- **免装开发环境（最省事）**：进入仓库顶部 **Actions → `Build ESP32-C3 Firmware`** 下载 `CyberXmasTree.ino.merged.bin`，用官方 [ESP Web Tool](https://espressif.github.io/esptool-js/) 从地址 `0x0` 一键烧录。
- **Windows 一键脚本**：
  ```powershell
  cd firmware
  .\flash.ps1 -Monitor
  ```
- **macOS / Linux 一键脚本**：
  ```bash
  cd firmware && chmod +x flash.sh && ./flash.sh
  ```
- **PlatformIO**：`cd firmware && pio run -t upload`
- **Arduino IDE 2.x**：打开 `firmware/CyberXmasTree/CyberXmasTree.ino` → 开发板选 `ESP32C3 Dev Module` → **`USB CDC On Boot: Enabled`** → **`Partition Scheme: Huge APP (3MB No OTA/1MB SPIFFS)`** → 安装 `Adafruit NeoPixel` / `Adafruit GFX Library` / `Adafruit SSD1306` → 上传。

---

## 🛒 V2 BOM 采购清单（全网淘宝/立创现货，单套约 ¥26–30）

| 位号 | 名称 / 规格 | 封装 | 数量 | 淘宝采购关键词 | 参考价 |
| :--- | :--- | :--- | :---: | :--- | :---: |
| **U1 (插 J1/J2)** | **ESP32-C3 SuperMini 开发板** | 2×8P 模块 | 1 | `ESP32-C3 SuperMini`（自带 Type-C、BLE/Wi-Fi） | ¥8 |
| **AMP (插 J5)** | **MAX98357A I2S 数字功放模块** | 1×7P 模块 | 1 | `MAX98357A 功放模块`（标准 7 针 `LRC BCLK DIN GAIN SD GND VIN`） | ¥5 |
| **SPK** | **2030 腔体小喇叭 (8Ω 1W / 4Ω 3W)** | 带线背胶 | 1 | `2030 腔体喇叭 8欧1W`（接 MAX98357A 喇叭口，背胶贴在树背面） | ¥2.5 |
| **OLED (插 J3)** | **0.96 寸 SSD1306 OLED (I2C 4针)** | 1×4P 模块 | 1 | `0.96寸 OLED I2C 4针`（**务必选 `GND-VCC-SCL-SDA` 线序**） | ¥7 |
| **LED1–LED15** | **WS2812B-Mini (3535) 全彩 LED** | 3535 SMD | 15 | `WS2812B 3535`（建议买 20 颗备用） | ¥3.5 |
| **J1, J2** | 2.54mm 单排母 `1×8P` | 直插 | 2 | 焊在背面插 ESP32-C3 SuperMini | ¥0.2 |
| **J5** | 2.54mm 单排母 `1×7P` | 直插 | 1 | 焊在背面左侧插 MAX98357A | ¥0.1 |
| **J3** | 2.54mm 单排母 `1×4P` | 直插 | 1 | 焊在正面插 0.96" OLED | ¥0.1 |
| **J4** | 2.54mm 单排针 `1×5P`（选焊） | 直插 | 1 | 背面扩展口（`3V3/GND/SCL/SDA/IO20`） | ¥0.1 |
| **D1** | SS34 / SS14 肖特基二极管 | SMA | 1 | 给 LED1 降压至 ~4.55V 确保 3.3V 数据电平稳定 | ¥0.1 |
| **R1** | 330Ω 电阻 | 0805 | 1 | WS2812 数据线阻尼保护 | ¥0.02 |
| **C1, C2** | 22µF 16V 贴片电容 | 1206 | 2 | 5V 总线及 MAX98357A 储能退耦 | ¥0.2 |
| **C3–C10** | 100nF (0.1µF) 贴片电容 | 0805 | 8 | LED 与 OLED 退耦 | ¥0.1 |
| **SW1, SW2** | 6×6mm 贴片轻触开关 | 6×6mm SMD | 2 | 背面 `MODE` 与 `MUSIC` 按键 | ¥0.2 |
| **支架** | **M3×20mm 六角铜柱 + M3×6mm 螺丝** | M3 | 2套 | 拧在底部 M3 孔，15.4° 仰角稳立桌面 | ¥1 |

---

## 🏭 嘉立创 0 元免费沉金打样参数

1. 在嘉立创领券中心领取 **「2-4 层沉金 EDA 专用券」**。
2. 上传 `manufacturing/CyberXmasTree_V2_Gold_Gerber.zip`：
   - **层数**：`2 层` | **尺寸**：`84 × 98 mm` | **数量**：`5 片` | **板厚**：`1.6 mm`
   - **阻焊颜色**：**`黑色`** | **表面处理**：**`沉金`**（整板沉金面积约 8%，满足免费沉金 ≤ 20% 规则）
   - 结算勾选沉金 EDA 专用券即可 0 元打样 5 片！

---

## 📌 V2 硬件引脚映射表

| ESP32-C3 引脚 | 对应网络 | 连接模块 |
| :--- | :--- | :--- |
| `GPIO4` | `LED_MCU_OUT` → `R1(330Ω)` → `LED_DIN_1` | 15 颗 `WS2812B-Mini` 串行全彩灯链 |
| `GPIO5` | `I2S_BCLK` | `MAX98357A` I2S 位时钟 (`BCLK`) |
| `GPIO1` | `I2S_LRC` | `MAX98357A` I2S 左右声道时钟 (`LRC`) |
| `GPIO0` | `I2S_DIN` | `MAX98357A` I2S 数字音频数据 (`DIN`) |
| `GPIO6 / GPIO7` | `I2C_SDA / I2C_SCL` | `0.96" OLED` (`0x3C`) + 背面 `J4` 扩展口 |
| `GPIO3 / GPIO10` | `BTN_MODE / BTN_MUSIC` | 背面双轻触按键 `SW1 / SW2` |
| `GPIO20` | `EXT_IO` | 背面 `J4` 扩展口第 5 脚 |
