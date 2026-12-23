<#
.SYNOPSIS
  CyberXmasTree V2.1 — Windows 一键编译与烧录脚本 (ESP32-C3 SuperMini)
.DESCRIPTION
  自动优先使用 PlatformIO (pio) 或 arduino-cli 编译并烧录 firmware/CyberXmasTree/CyberXmasTree.ino。
.EXAMPLE
  .\flash.ps1                  # 自动检测工具与串口并编译烧录
  .\flash.ps1 -Port COM5       # 指定串口烧录
  .\flash.ps1 -BuildOnly       # 仅编译验证，不烧录
  .\flash.ps1 -Monitor         # 烧录后打开 115200 串口调试终端
#>
param(
  [string]$Port = "",
  [switch]$BuildOnly,
  [switch]$Monitor,
  [ValidateSet("auto", "pio", "arduino")]
  [string]$Tool = "auto"
)

$ErrorActionPreference = "Stop"
$FirmwareDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SketchDir   = Join-Path $FirmwareDir "CyberXmasTree"
$Fqbn        = "esp32:esp32:esp32c3:CDCOnBoot=cdc,PartitionScheme=huge_app"

Write-Host "=== CyberXmasTree V2.1 Firmware Builder & Flasher ===" -ForegroundColor Cyan

# Detect available toolchain
$pioCmd = Get-Command pio -ErrorAction SilentlyContinue
if (-not $pioCmd -and (Test-Path "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe")) {
  $pioCmd = Get-Command "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe"
}
$acliCmd = Get-Command arduino-cli -ErrorAction SilentlyContinue

$chosen = $Tool
if ($chosen -eq "auto") {
  if ($pioCmd) { $chosen = "pio" }
  elseif ($acliCmd) { $chosen = "arduino" }
  else {
    Write-Host "[ERROR] 未检测到 PlatformIO (pio) 或 arduino-cli！" -ForegroundColor Red
    Write-Host "请选择以下任意一种方式安装：" -ForegroundColor Yellow
    Write-Host "  1) 安装 PlatformIO:   pip install -U platformio"
    Write-Host "  2) 安装 arduino-cli:  winget install ArduinoSA.CLI"
    Write-Host "  3) 或直接使用 Arduino IDE 图形界面，详见 firmware/FLASH_GUIDE.md"
    exit 1
  }
}

# Helper: list Windows COM ports when flashing
if (-not $BuildOnly -and -not $Port) {
  $ports = [System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object
  if ($ports.Count -gt 0) {
    Write-Host "检测到串口: $($ports -join ', ')" -ForegroundColor Green
    if ($ports.Count -eq 1) { $Port = $ports[0] }
  } else {
    Write-Host "[WARN] 暂未检测到串口。若使用 ESP32-C3 SuperMini 首次烧录，请按住 BOOT 再按一次 RESET 后松开 BOOT。" -ForegroundColor Yellow
  }
}

if ($chosen -eq "pio") {
  if (-not $pioCmd) { throw "未找到 pio，请先执行: pip install -U platformio" }
  Write-Host "[Tool] PlatformIO -> $($pioCmd.Source)" -ForegroundColor Green
  Push-Location $FirmwareDir
  try {
    if ($BuildOnly) {
      & $pioCmd.Source run
    } else {
      $argsList = @("run", "-t", "upload")
      if ($Port) { $argsList += @("--upload-port", $Port) }
      & $pioCmd.Source @argsList
      if ($Monitor) {
        $monArgs = @("device", "monitor", "-b", "115200")
        if ($Port) { $monArgs += @("-p", $Port) }
        & $pioCmd.Source @monArgs
      }
    }
  } finally {
    Pop-Location
  }
} else {
  if (-not $acliCmd) { throw "未找到 arduino-cli，请先执行: winget install ArduinoSA.CLI" }
  Write-Host "[Tool] arduino-cli -> $($acliCmd.Source)" -ForegroundColor Green

  # Ensure Espressif board index & ESP32 core + 3 Adafruit libraries are installed
  & $acliCmd.Source config init --overwrite 2>$null | Out-Null
  & $acliCmd.Source config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
  $coreList = (& $acliCmd.Source core list) | Out-String
  if ($coreList -notmatch "esp32:esp32") {
    Write-Host "[Setup] 正在安装 esp32:esp32 核心包（首次较慢，请稍候）..." -ForegroundColor Yellow
    & $acliCmd.Source core update-index
    & $acliCmd.Source core install esp32:esp32
  }
  foreach ($lib in @("Adafruit NeoPixel", "Adafruit GFX Library", "Adafruit SSD1306")) {
    & $acliCmd.Source lib install $lib | Out-Null
  }

  $OutDir = Join-Path $FirmwareDir "build"
  Write-Host "[Build] 编译 FQBN: $Fqbn" -ForegroundColor Cyan
  & $acliCmd.Source compile --fqbn $Fqbn --output-dir $OutDir $SketchDir

  if (-not $BuildOnly) {
    if (-not $Port) {
      Write-Host "[ERROR] 检测到多个或零个串口，请用 -Port COMx 指定 ESP32-C3 串口！" -ForegroundColor Red
      & $acliCmd.Source board list
      exit 1
    }
    Write-Host "[Upload] 正在烧录到 $Port ..." -ForegroundColor Cyan
    & $acliCmd.Source upload -p $Port --fqbn $Fqbn --input-dir $OutDir $SketchDir
    Write-Host "[DONE] 烧录成功！按一次板载 RESET 或重新上电即可运行。" -ForegroundColor Green
    if ($Monitor) {
      & $acliCmd.Source monitor -p $Port -c baudrate=115200
    }
  }
}
