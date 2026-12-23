/*
 * CyberXmasTree V2.1 — Black & 24K Gold ENIG Edition
 * Hardware: ESP32-C3 SuperMini + 15x WS2812B-Mini + 0.96" SSD1306 OLED + MAX98357A I2S Hi-Fi Speaker
 *
 * Compatible with ALL Arduino-ESP32 Cores:
 *   - Arduino-ESP32 Core 4.x (ESP-IDF 5.x/6.x, new unified <BLE.h> + i2s_std.h)
 *   - Arduino-ESP32 Core 3.x (ESP-IDF 5.x, legacy <BLEDevice.h> + i2s_std.h)
 *   - Arduino-ESP32 Core 2.x (ESP-IDF 4.x, legacy <BLEDevice.h> + driver/i2s.h)
 *
 * Interactive Features:
 *  - Web Bluetooth (BLE GATT) direct connection from https://baitics.github.io/cyber-xmas-tree/
 *  - 6-Voice Polyphonic Swiss Music-Box Synthesizer over I2S -> MAX98357A + 8ohm 1W Speaker
 *  - Live Interactive Piano Notes (play on web app -> real tree plays & sparkles!)
 *  - 8 Spatial 2D LED Animations + Per-LED Custom Paint Mode (15 pixels)
 *  - 128x64 OLED Gift Card + Animated Tree + Live Pixel Doodle Canvas + Optional Wi-Fi NTP Clock
 *  - USB Serial Monitor (115200 baud) interactive diagnostics & command tester
 *
 * Arduino IDE Setup:
 *  - Board:            "ESP32C3 Dev Module"
 *  - USB CDC On Boot:  "Enabled"
 *  - Partition Scheme: "Huge APP (3MB No OTA/1MB SPIFFS)"  <-- required for BLE + WiFi
 *  - Libraries:        Adafruit NeoPixel, Adafruit GFX Library, Adafruit SSD1306
 *
 * PlatformIO Setup:
 *  - Run inside firmware/:  pio run -t upload
 */

#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <time.h>
#include <Preferences.h>
#include <esp_idf_version.h>
#include <esp_arduino_version.h>
#include <Adafruit_NeoPixel.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 4
  #define USE_NEW_BLE_V4 1
  #include <BLE.h>
#else
  #define USE_NEW_BLE_V4 0
  #include <BLEDevice.h>
  #include <BLEServer.h>
  #include <BLEUtils.h>
  #include <BLE2902.h>
#endif

#if ESP_IDF_VERSION_MAJOR >= 5
  #include <driver/i2s_std.h>
#else
  #include "driver/i2s.h"
#endif

// ==================== V2 HARDWARE PINOUT (Matches PCB V2 100%) ====================
#define LED_PIN         4
#define LED_COUNT       15
#define I2C_SDA_PIN     6
#define I2C_SCL_PIN     7
#define OLED_I2C_ADDR   0x3C   // Change to 0x3D if your 0.96" OLED module uses 0x3D
#define I2S_BCLK_PIN    5
#define I2S_LRC_PIN     1
#define I2S_DIN_PIN     0
#define BTN_MODE_PIN    3
#define BTN_MUSIC_PIN   10
#define EXT_IO_PIN      20

// ==================== BLE GATT UUIDs (Matches Web App 100%) ====================
#define BLE_DEV_NAME       "CyberXmasTree"
#define SERVICE_UUID       "12250001-2026-4c45-4458-4d4153545245"
#define CHAR_CMD_UUID      "12250002-2026-4c45-4458-4d4153545245"
#define CHAR_STATE_UUID    "12250003-2026-4c45-4458-4d4153545245"
#define CHAR_DOODLE_UUID   "12250004-2026-4c45-4458-4d4153545245"

// ==================== TYPES (Declared before functions for Arduino .ino auto-prototyping) ====================
struct Btn { uint8_t pin; bool last; uint32_t t0; bool longDone; };

// ==================== 2D TREE GEOMETRY (1+2+3+4+5 = 15) ====================
const uint8_t LED_ROW[LED_COUNT] = { 0, 1,1, 2,2,2, 3,3,3,3, 4,4,4,4,4 };
const uint8_t LED_COL[LED_COUNT] = { 2, 1,3, 0,2,4, 0,1,3,4, 0,1,2,3,4 };

// ==================== HARDWARE OBJECTS ====================
Adafruit_NeoPixel strip(LED_COUNT, LED_PIN, NEO_GRB + NEO_KHZ800);
Adafruit_SSD1306  display(128, 64, &Wire, -1);
Preferences       prefs;

#if USE_NEW_BLE_V4
BLECharacteristic  stateChar;
#else
BLECharacteristic* pStateChar = nullptr;
#endif
bool bleConnected = false;
bool oledReady    = false;
bool i2sReady     = false;

#if ESP_IDF_VERSION_MAJOR >= 5
i2s_chan_handle_t i2sTxChan = nullptr;
#endif

// ==================== APP STATE ====================
String  recipientName = "FOR YOU";
String  blessingText  = "Merry Christmas!";
uint8_t currentEffect = 0;   // 0..7 animations, 8 = custom paint
uint8_t brightness    = 90;  // 10..200 (default 90 keeps USB current ~180-320mA)
uint8_t animSpeed     = 3;   // 1..5
bool    ledsEnabled   = true;

uint8_t customRGB[LED_COUNT][3];
uint8_t sparkleFlash[LED_COUNT] = {0}; // live note sparkle overlay

const uint8_t NUM_PAGES = 5;
uint8_t currentPage = 0; // 0=Card, 1=Tree, 2=Clock/BLE, 3=MusicBox, 4=Doodle
uint8_t doodleBuf[1024]; // 128x64 1-bit bitmap drawn from web app
bool    hasDoodle = false;

bool    musicPlaying = false;
uint8_t currentSong  = 0;
uint8_t speakerVol   = 65; // 0..100

const char* EFFECT_NAMES[9] = {
  "Gold Starlight", "Rainbow Wave", "Winter Snow", "Candy Cane",
  "Aurora Glow", "Warm Candle", "Sparkle Party", "Auto Showcase", "Custom Paint"
};
const char* SONG_NAMES[4] = {
  "Jingle Bells", "Merry Xmas", "Silent Night", "Canon MusicBox"
};

// ==================== POLYPHONIC I2S MUSIC-BOX SYNTHESIZER ====================
#define SAMPLE_RATE     22050
#define MAX_VOICES      6
#define SIN_TABLE_SIZE  256

int16_t sinTable[SIN_TABLE_SIZE];

struct Voice {
  bool     active;
  float    phase;
  float    phaseInc;
  float    env;
  float    decay;
  float    amp;
};
Voice voices[MAX_VOICES];
portMUX_TYPE synthMux = portMUX_INITIALIZER_UNLOCKED;

void initSynth() {
  for (int i = 0; i < SIN_TABLE_SIZE; i++) {
    sinTable[i] = (int16_t)(sinf(2.0f * PI * i / SIN_TABLE_SIZE) * 32767.0f);
  }
  memset(voices, 0, sizeof(voices));

#if ESP_IDF_VERSION_MAJOR >= 5
  i2s_chan_config_t chan_cfg = I2S_CHANNEL_DEFAULT_CONFIG(I2S_NUM_0, I2S_ROLE_MASTER);
  if (i2s_new_channel(&chan_cfg, &i2sTxChan, NULL) == ESP_OK) {
    i2s_std_config_t std_cfg = {};
    std_cfg.clk_cfg  = I2S_STD_CLK_DEFAULT_CONFIG(SAMPLE_RATE);
    std_cfg.slot_cfg = I2S_STD_PHILIPS_SLOT_DEFAULT_CONFIG(I2S_DATA_BIT_WIDTH_16BIT, I2S_SLOT_MODE_STEREO);
    std_cfg.gpio_cfg.mclk = I2S_GPIO_UNUSED;
    std_cfg.gpio_cfg.bclk = (gpio_num_t)I2S_BCLK_PIN;
    std_cfg.gpio_cfg.ws   = (gpio_num_t)I2S_LRC_PIN;
    std_cfg.gpio_cfg.dout = (gpio_num_t)I2S_DIN_PIN;
    std_cfg.gpio_cfg.din  = I2S_GPIO_UNUSED;
    if (i2s_channel_init_std_mode(i2sTxChan, &std_cfg) == ESP_OK &&
        i2s_channel_enable(i2sTxChan) == ESP_OK) {
      i2sReady = true;
    }
  }
#else
  i2s_config_t i2s_cfg = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_TX),
    .sample_rate = SAMPLE_RATE,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_16BIT,
    .channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT,
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 6,
    .dma_buf_len = 256,
    .use_apll = false,
    .tx_desc_auto_clear = true,
    .fixed_mclk = 0
  };
  i2s_pin_config_t pin_cfg = {
    .bck_io_num = I2S_BCLK_PIN,
    .ws_io_num = I2S_LRC_PIN,
    .data_out_num = I2S_DIN_PIN,
    .data_in_num = I2S_PIN_NO_CHANGE
  };
  if (i2s_driver_install(I2S_NUM_0, &i2s_cfg, 0, NULL) == ESP_OK &&
      i2s_set_pin(I2S_NUM_0, &pin_cfg) == ESP_OK) {
    i2s_zero_dma_buffer(I2S_NUM_0);
    i2sReady = true;
  }
#endif
}

void triggerChime(float freqHz, float velocity = 0.85f, float decayRate = 0.99972f) {
  if (freqHz < 60.0f) return;
  portENTER_CRITICAL(&synthMux);
  int slot = 0;
  float minEnv = 2.0f;
  for (int i = 0; i < MAX_VOICES; i++) {
    if (!voices[i].active) { slot = i; break; }
    if (voices[i].env < minEnv) { minEnv = voices[i].env; slot = i; }
  }
  voices[slot].active   = true;
  voices[slot].phase    = 0.0f;
  voices[slot].phaseInc = (freqHz * SIN_TABLE_SIZE) / (float)SAMPLE_RATE;
  voices[slot].env      = 1.0f;
  voices[slot].decay    = decayRate;
  voices[slot].amp      = velocity;
  portEXIT_CRITICAL(&synthMux);

  // Sparkle LED row corresponding to pitch (high notes near top star)
  int row = constrain((int)((freqHz - 260.0f) / 140.0f), 0, 4);
  row = 4 - row;
  for (int i = 0; i < LED_COUNT; i++) {
    if (LED_ROW[i] == row) sparkleFlash[i] = 255;
  }
}

void audioTask(void* param) {
  (void)param;
  int16_t buf[256 * 2]; // stereo interleaved
  while (true) {
    if (!i2sReady) {
      vTaskDelay(pdMS_TO_TICKS(50));
      continue;
    }
    float volScale = (speakerVol / 100.0f) * 0.28f;
    for (int s = 0; s < 256; s++) {
      float mix = 0.0f;
      portENTER_CRITICAL(&synthMux);
      for (int v = 0; v < MAX_VOICES; v++) {
        if (!voices[v].active) continue;
        uint8_t p1 = ((uint32_t)voices[v].phase) & 0xFF;
        uint8_t p2 = ((uint32_t)(voices[v].phase * 2.0f)) & 0xFF;
        uint8_t p3 = ((uint32_t)(voices[v].phase * 3.0f)) & 0xFF;
        // Swiss music-box timbre: warm fundamental + gentle 2nd & 3rd bell shimmer
        float sample = (sinTable[p1] * 0.72f + sinTable[p2] * 0.20f + sinTable[p3] * 0.08f * voices[v].env);
        mix += sample * voices[v].env * voices[v].amp;
        voices[v].phase += voices[v].phaseInc;
        if (voices[v].phase >= SIN_TABLE_SIZE) voices[v].phase -= SIN_TABLE_SIZE;
        voices[v].env *= voices[v].decay;
        if (voices[v].env < 0.002f) voices[v].active = false;
      }
      portEXIT_CRITICAL(&synthMux);
      int32_t out = (int32_t)(mix * volScale);
      out = constrain(out, -32000, 32000);
      buf[s * 2]     = (int16_t)out;
      buf[s * 2 + 1] = (int16_t)out;
    }
    size_t written = 0;
#if ESP_IDF_VERSION_MAJOR >= 5
    i2s_channel_write(i2sTxChan, buf, sizeof(buf), &written, portMAX_DELAY);
#else
    i2s_write(I2S_NUM_0, buf, sizeof(buf), &written, portMAX_DELAY);
#endif
  }
}

// ==================== POLYPHONIC CHRISTMAS MUSIC BOX SCORES ====================
struct ChordStep { uint16_t melody; uint16_t bass; uint16_t durMs; };

// Song 0: Jingle Bells
const ChordStep SONG_0[] = {
  {659,262,260},{659,0,260},{659,330,520},
  {659,262,260},{659,0,260},{659,330,520},
  {659,262,260},{784,330,260},{523,262,360},{587,294,160},{659,330,780},
  {698,349,260},{698,0,260},{698,349,360},{698,0,160},
  {698,349,260},{659,330,260},{659,262,260},{659,0,130},{659,0,130},
  {659,294,260},{587,247,260},{587,294,260},{659,330,260},{587,294,520},{784,392,520},
  {0,0,350}
};
// Song 1: We Wish You a Merry Christmas
const ChordStep SONG_1[] = {
  {392,196,280},{523,262,280},{523,0,140},{587,0,140},{523,0,140},{494,0,140},
  {440,220,280},{440,0,280},{440,220,280},
  {587,294,280},{587,0,140},{659,0,140},{587,0,140},{523,0,140},
  {494,247,280},{392,196,280},{392,0,280},
  {659,330,280},{659,0,140},{698,0,140},{659,0,140},{587,0,140},
  {523,262,280},{440,220,280},{392,196,140},{392,0,140},
  {440,220,280},{587,294,280},{494,247,280},{523,262,720},
  {0,0,400}
};
// Song 2: Silent Night
const ChordStep SONG_2[] = {
  {784,262,480},{880,0,160},{784,330,320},{659,262,760},
  {784,262,480},{880,0,160},{784,330,320},{659,262,760},
  {1175,392,640},{1175,0,320},{988,392,760},
  {1047,262,640},{1047,0,320},{784,330,760},
  {880,349,640},{880,0,320},{1047,349,480},{988,0,160},{880,349,320},
  {784,262,480},{880,0,160},{784,330,320},{659,262,820},
  {0,0,450}
};
// Song 3: Canon in D Music Box
const ChordStep SONG_3[] = {
  {740,294,450},{659,220,450},{587,247,450},{554,185,450},
  {494,196,450},{440,147,450},{494,196,450},{554,220,450},
  {587,294,225},{740,0,225},{880,220,225},{784,0,225},
  {740,247,225},{587,0,225},{740,185,225},{659,0,225},
  {587,196,225},{494,0,225},{587,147,225},{440,0,225},
  {494,196,225},{587,0,225},{554,220,450},
  {0,0,350}
};

const ChordStep* SONGS[4] = { SONG_0, SONG_1, SONG_2, SONG_3 };
const uint16_t SONG_LEN[4] = {
  sizeof(SONG_0)/sizeof(ChordStep), sizeof(SONG_1)/sizeof(ChordStep),
  sizeof(SONG_2)/sizeof(ChordStep), sizeof(SONG_3)/sizeof(ChordStep)
};

uint16_t stepIdx = 0;
uint32_t nextStepMs = 0;

void updateSequencer() {
  if (!musicPlaying) return;
  uint32_t now = millis();
  if (now >= nextStepMs) {
    const ChordStep& st = SONGS[currentSong][stepIdx];
    if (st.melody > 0) triggerChime((float)st.melody, 0.85f, 0.99974f);
    if (st.bass   > 0) triggerChime((float)st.bass,   0.45f, 0.99978f);
    nextStepMs = now + st.durMs;
    stepIdx = (stepIdx + 1) % SONG_LEN[currentSong];
  }
}

// ==================== BLE CALLBACKS & STATE SYNC ====================
String escapeJson(const String& s) {
  String out;
  out.reserve(s.length() + 4);
  for (size_t i = 0; i < s.length(); i++) {
    char ch = s.charAt(i);
    if (ch == '"' || ch == '\\') out += '\\';
    if (ch >= 32) out += ch;
  }
  return out;
}

void notifyState() {
  String json = "{\"e\":" + String(currentEffect) +
                ",\"b\":" + String(brightness) +
                ",\"s\":" + String(animSpeed) +
                ",\"p\":" + String(currentPage) +
                ",\"m\":" + String(musicPlaying ? 1 : 0) +
                ",\"t\":" + String(currentSong) +
                ",\"v\":" + String(speakerVol) +
                ",\"n\":\"" + escapeJson(recipientName) + "\"" +
                ",\"g\":\"" + escapeJson(blessingText) + "\"}";
#if USE_NEW_BLE_V4
  if (!stateChar) return;
  stateChar.setValue((const uint8_t*)json.c_str(), json.length());
  if (bleConnected && stateChar.getSubscribedCount() > 0) stateChar.notify();
#else
  if (!pStateChar) return;
  pStateChar->setValue((uint8_t*)json.c_str(), json.length());
  if (bleConnected) pStateChar->notify();
#endif
}

void handleCommand(const String& rawCmd) {
  String cmd = rawCmd;
  cmd.trim();
  if (cmd.length() < 2) return;
  char op = cmd.charAt(0);
  String val = (cmd.length() > 2 && cmd.charAt(1) == ':') ? cmd.substring(2) : cmd.substring(1);

  switch (op) {
    case 'E': // Effect 0..8
      ledsEnabled = true;
      currentEffect = constrain(val.toInt(), 0, 8);
      prefs.putUChar("eff", currentEffect);
      break;
    case 'B': // Brightness 10..200
      brightness = constrain(val.toInt(), 10, 200);
      prefs.putUChar("bri", brightness);
      break;
    case 'S': { // Speed: accepts 1..5 directly OR 15..120 (auto-mapped to 1..5)
      int raw = val.toInt();
      if (raw > 5) animSpeed = constrain((int)roundf((raw - 15.0f) / 105.0f * 4.0f + 1.0f), 1, 5);
      else         animSpeed = constrain(raw, 1, 5);
      break;
    }
    case 'P': { // Paint single pixel: P:idx,r,g,b
      int c1 = val.indexOf(','), c2 = val.indexOf(',', c1 + 1), c3 = val.indexOf(',', c2 + 1);
      if (c1 > 0 && c2 > c1 && c3 > c2) {
        int idx = constrain(val.substring(0, c1).toInt(), 0, LED_COUNT - 1);
        customRGB[idx][0] = constrain(val.substring(c1 + 1, c2).toInt(), 0, 255);
        customRGB[idx][1] = constrain(val.substring(c2 + 1, c3).toInt(), 0, 255);
        customRGB[idx][2] = constrain(val.substring(c3 + 1).toInt(), 0, 255);
        currentEffect = 8;
        ledsEnabled = true;
      }
      break;
    }
    case 'N': // Recipient name
      recipientName = val.substring(0, 16);
      prefs.putString("name", recipientName);
      currentPage = 0;
      break;
    case 'M': // Blessing text
      blessingText = val.substring(0, 20);
      prefs.putString("msg", blessingText);
      currentPage = 0;
      break;
    case 'G': // OLED page 0..4
      currentPage = constrain(val.toInt(), 0, NUM_PAGES - 1);
      break;
    case 'K': { // Live piano chime note: K:freqHz
      float hz = val.toFloat();
      if (hz >= 100.0f && hz <= 2400.0f) {
        triggerChime(hz, 0.92f, 0.99972f);
      }
      break;
    }
    case 'T': { // Song + play/pause: T:songIdx,0|1
      int comma = val.indexOf(',');
      if (comma > 0) {
        uint8_t s = constrain(val.substring(0, comma).toInt(), 0, 3);
        bool play = val.substring(comma + 1).toInt() != 0;
        if (s != currentSong) { currentSong = s; stepIdx = 0; }
        musicPlaying = play;
        if (musicPlaying) nextStepMs = 0;
      }
      break;
    }
    case 'V': // Volume 0..100
      speakerVol = constrain(val.toInt(), 0, 100);
      prefs.putUChar("vol", speakerVol);
      break;
    case 'W': { // Wi-Fi credentials for NTP clock: W:ssid|pass
      int sep = val.indexOf('|');
      if (sep > 0) {
        String ssid = val.substring(0, sep);
        String pass = val.substring(sep + 1);
        prefs.putString("ssid", ssid);
        prefs.putString("pass", pass);
        WiFi.mode(WIFI_STA);
        WiFi.begin(ssid.c_str(), pass.c_str());
        configTime(8 * 3600, 0, "ntp.aliyun.com", "pool.ntp.org");
        Serial.printf("[WiFi] Connecting to %s...\n", ssid.c_str());
      }
      break;
    }
  }
  Serial.printf("[CMD] %s\n", cmd.c_str());
  notifyState();
}

#if USE_NEW_BLE_V4

void initBLE() {
  if (!BLE.begin(BLE_DEV_NAME)) {
    Serial.println("[BLE] Initialization failed!");
    return;
  }
  BLE.setMTU(185);
  BLEServer server = BLE.createServer();
  if (!server) {
    Serial.println("[BLE] Failed to create server!");
    return;
  }

  server.onConnect([](BLEServer /*srv*/, const BLEConnInfo& /*conn*/) {
    bleConnected = true;
    Serial.println("[BLE] Client connected");
    triggerChime(880, 0.6f);
    triggerChime(1175, 0.6f);
    notifyState();
  });
  server.onDisconnect([](BLEServer srv, const BLEConnInfo& /*conn*/, uint8_t /*reason*/) {
    bleConnected = false;
    Serial.println("[BLE] Client disconnected -> restarting advertising");
    srv.startAdvertising();
  });

  const BLEUUID svcUuid(SERVICE_UUID);
  BLEService svc = server.createService(svcUuid);
  if (!svc) {
    Serial.println("[BLE] Failed to create service!");
    return;
  }

  BLECharacteristic cmdChr = svc.createCharacteristic(
    BLEUUID(CHAR_CMD_UUID),
    BLEProperty::Write | BLEProperty::WriteNR,
    BLEPermission::WriteOpen
  );
  if (cmdChr) {
    cmdChr.onWrite([](BLECharacteristic& c, const BLEConnInfo& /*conn*/) {
      handleCommand(c.getStringValue());
    });
  }

  stateChar = svc.createCharacteristic(
    BLEUUID(CHAR_STATE_UUID),
    BLEProperty::Read | BLEProperty::Notify,
    BLEPermission::ReadOpen
  );

  BLECharacteristic doodleChr = svc.createCharacteristic(
    BLEUUID(CHAR_DOODLE_UUID),
    BLEProperty::Write | BLEProperty::WriteNR,
    BLEPermission::WriteOpen
  );
  if (doodleChr) {
    doodleChr.onWrite([](BLECharacteristic& c, const BLEConnInfo& /*conn*/) {
      // Binary-safe chunk format: [chunkIdx (0..7)] + 128 bytes bitmap (8 * 128 = 1024 bytes = 128x64 OLED)
      size_t len = 0;
      const uint8_t* pData = c.getValue(&len);
      if (pData && len >= 2) {
        uint8_t chunk = pData[0];
        if (chunk < 8) {
          size_t copyLen = min((size_t)128, len - 1);
          memcpy(doodleBuf + chunk * 128, pData + 1, copyLen);
          hasDoodle = true;
          currentPage = 4;
        }
      }
    });
  }

  server.start();
  BLEAdvertising adv = BLE.getAdvertising();
  adv.addServiceUUID(svcUuid);
  adv.start();
  notifyState();
}

#else

class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer*) override {
    bleConnected = true;
    Serial.println("[BLE] Client connected");
    triggerChime(880, 0.6f);
    triggerChime(1175, 0.6f);
    notifyState();
  }
  void onDisconnect(BLEServer* s) override {
    bleConnected = false;
    Serial.println("[BLE] Client disconnected -> restarting advertising");
    s->startAdvertising();
  }
};

class CmdCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) override {
    uint8_t* pData = c->getData();
    size_t len = c->getLength();
    if (!pData || len == 0) return;
    String val;
    val.reserve(len);
    for (size_t i = 0; i < len; i++) val += (char)pData[i];
    handleCommand(val);
  }
};

class DoodleCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) override {
    // Binary-safe chunk format: [chunkIdx (0..7)] + 128 bytes bitmap (8 * 128 = 1024 bytes = 128x64 OLED)
    uint8_t* pData = c->getData();
    size_t len = c->getLength();
    if (pData && len >= 2) {
      uint8_t chunk = pData[0];
      if (chunk < 8) {
        size_t copyLen = min((size_t)128, len - 1);
        memcpy(doodleBuf + chunk * 128, pData + 1, copyLen);
        hasDoodle = true;
        currentPage = 4;
      }
    }
  }
};

void initBLE() {
  BLEDevice::init(BLE_DEV_NAME);
  BLEDevice::setMTU(185);
  BLEServer* pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());
  BLEService* pService = pServer->createService(SERVICE_UUID);

  BLECharacteristic* pCmd = pService->createCharacteristic(
    CHAR_CMD_UUID, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR
  );
  pCmd->setCallbacks(new CmdCallbacks());

  pStateChar = pService->createCharacteristic(
    CHAR_STATE_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pStateChar->addDescriptor(new BLE2902());

  BLECharacteristic* pDoodle = pService->createCharacteristic(
    CHAR_DOODLE_UUID, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR
  );
  pDoodle->setCallbacks(new DoodleCallbacks());

  pService->start();
  BLEAdvertising* pAdv = BLEDevice::getAdvertising();
  pAdv->addServiceUUID(SERVICE_UUID);
  pAdv->setScanResponse(true);
  pAdv->start();
  notifyState();
}

#endif

// ==================== LED ANIMATION ENGINE ====================
uint32_t hsvColor(uint16_t hue, uint8_t sat, uint8_t val) {
  return strip.gamma32(strip.ColorHSV(hue, sat, val));
}

void renderLEDs(uint32_t now) {
  if (!ledsEnabled) { strip.clear(); strip.show(); return; }

  float spd = 0.45f + animSpeed * 0.25f;
  uint32_t t = (uint32_t)(now * spd);
  uint8_t eff = (currentEffect == 7) ? ((now / 12000UL) % 7) : currentEffect;

  for (uint8_t i = 0; i < LED_COUNT; i++) {
    uint8_t row = LED_ROW[i], col = LED_COL[i];
    uint8_t r = 0, g = 0, b = 0;

    if (eff == 8) {
      r = customRGB[i][0]; g = customRGB[i][1]; b = customRGB[i][2];
    } else {
      uint32_t c = 0;
      switch (eff) {
        case 0: // Gold Starlight (Matches Black + 24K Gold PCB)
          if (i == 0) {
            uint8_t p = 190 + (uint8_t)(65.0f * sinf(t * 0.004f));
            c = strip.Color(p, (uint8_t)(p * 0.72f), 15);
          } else {
            float tw = 0.45f + 0.55f * sinf(t * 0.003f + i * 1.7f);
            uint8_t v = (uint8_t)(255 * tw);
            uint8_t k = (i + (now / 5000UL)) % 4;
            if (k == 0)      c = strip.Color(v, (uint8_t)(v * 0.68f), 10);
            else if (k == 1) c = strip.Color(v, v / 14, v / 10);
            else if (k == 2) c = strip.Color(v / 14, v, v / 6);
            else             c = strip.Color(v / 3, (uint8_t)(v * 0.85f), v);
          }
          break;
        case 1:
          c = hsvColor((uint16_t)(t * 14UL + row * 9500UL + col * 3800UL), 240, 255);
          break;
        case 2: {
          float w = sinf(t * 0.005f - row * 1.15f + col * 0.55f);
          uint8_t br = (w > 0.25f) ? (uint8_t)((w - 0.25f) * 340.0f) : 25;
          c = (i == 0) ? strip.Color(255, 210, 90) : strip.Color(br, br, min(255, br + 70));
          break;
        }
        case 3: {
          uint8_t ph = (i + (t / 240UL)) % 3;
          c = (i == 0) ? strip.Color(255, 200, 40) : (ph == 0 ? strip.Color(255, 18, 28) : (ph == 1 ? strip.Color(240, 240, 255) : strip.Color(15, 215, 60)));
          break;
        }
        case 4: {
          uint16_t hue = 22000 + (uint16_t)(18000.0f * (0.5f + 0.5f * sinf(t * 0.0014f + row * 0.7f + col * 0.35f)));
          uint8_t val = 110 + (uint8_t)(145.0f * (0.5f + 0.5f * sinf(t * 0.0022f + i * 0.9f)));
          c = hsvColor(hue, 220, val);
          break;
        }
        case 5: {
          float fl = 0.65f + 0.35f * sinf(t * 0.007f + i * 2.3f) * cosf(t * 0.011f + i);
          c = strip.Color((uint8_t)(255 * fl), (uint8_t)(135 * fl), (uint8_t)(22 * fl));
          break;
        }
        case 6: {
          uint16_t hue = (uint16_t)(i * 4369UL + t * 8UL);
          float sp = powf(0.5f + 0.5f * sinf(t * 0.006f + i * 2.618f), 3.0f);
          c = hsvColor(hue, (i == 0) ? 140 : 210, (uint8_t)(35 + 220 * sp));
          break;
        }
      }
      r = (c >> 16) & 0xFF; g = (c >> 8) & 0xFF; b = c & 0xFF;
    }

    // Blend live note sparkle flash
    if (sparkleFlash[i] > 0) {
      r = min(255, r + sparkleFlash[i]);
      g = min(255, g + (int)(sparkleFlash[i] * 0.85f));
      b = min(255, b + (int)(sparkleFlash[i] * 0.45f));
      sparkleFlash[i] = (sparkleFlash[i] > 18) ? (sparkleFlash[i] - 18) : 0;
    }
    strip.setPixelColor(i, strip.Color(r, g, b));
  }
  strip.setBrightness(brightness);
  strip.show();
}

// ==================== OLED DISPLAY ENGINE ====================
struct Flake { float x, y, vy; };
Flake flakes[14];

void drawCentered(const String& txt, int y, uint8_t size) {
  display.setTextSize(size);
  int16_t x1, y1; uint16_t w, h;
  display.getTextBounds(txt, 0, y, &x1, &y1, &w, &h);
  display.setCursor(max(0, (128 - (int)w) / 2), y);
  display.print(txt);
}

void updateOLED(uint32_t now) {
  if (!oledReady) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  if (currentPage == 4 && hasDoodle) {
    display.drawBitmap(0, 0, doodleBuf, 128, 64, SSD1306_WHITE);
    display.display();
    return;
  }

  for (int i = 0; i < 14; i++) {
    flakes[i].y += flakes[i].vy;
    if (flakes[i].y > 63) { flakes[i].y = 0; flakes[i].x = random(0, 128); }
    display.drawPixel((int)flakes[i].x, (int)flakes[i].y, SSD1306_WHITE);
  }

  if (currentPage == 0) {
    display.drawRoundRect(1, 1, 126, 62, 5, SSD1306_WHITE);
    drawCentered(blessingText, 8, 1);
    display.drawFastHLine(16, 20, 96, SSD1306_WHITE);
    drawCentered(recipientName, 26, (recipientName.length() <= 9) ? 2 : 1);
    drawCentered(String(bleConnected ? "[BLE] " : "* ") + EFFECT_NAMES[currentEffect], 50, 1);
  } else if (currentPage == 1) {
    int cx = 30;
    if ((now / 350) % 2 == 0) display.fillCircle(cx, 8, 3, SSD1306_WHITE);
    else display.drawPixel(cx, 8, SSD1306_WHITE);
    display.drawTriangle(cx, 12, cx - 12, 26, cx + 12, 26, SSD1306_WHITE);
    display.drawTriangle(cx, 20, cx - 18, 38, cx + 18, 38, SSD1306_WHITE);
    display.drawTriangle(cx, 30, cx - 24, 52, cx + 24, 52, SSD1306_WHITE);
    display.fillRect(cx - 4, 52, 8, 9, SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(60, 10); display.print("CYBER XMAS");
    display.setCursor(60, 23); display.print("GOLD V2.1");
    display.setCursor(60, 37); display.print(recipientName.substring(0, 10));
    display.setCursor(60, 51); display.print(bleConnected ? "BLE Linked" : "Ready BLE");
  } else if (currentPage == 2) {
    struct tm ti;
    if (getLocalTime(&ti, 5)) {
      char buf[16];
      sprintf(buf, "%02d:%02d:%02d", ti.tm_hour, ti.tm_min, ti.tm_sec);
      drawCentered("XMAS CLOCK", 6, 1);
      drawCentered(String(buf), 24, 2);
      sprintf(buf, "%04d-%02d-%02d", ti.tm_year + 1900, ti.tm_mon + 1, ti.tm_mday);
      drawCentered(String(buf), 48, 1);
    } else {
      drawCentered("WEB BLUETOOTH", 6, 1);
      display.drawFastHLine(10, 17, 108, SSD1306_WHITE);
      drawCentered("baitics.github.io", 26, 1);
      drawCentered("/cyber-xmas-tree", 38, 1);
      drawCentered(bleConnected ? "Status: Connected" : "Status: Ready", 52, 1);
    }
  } else {
    drawCentered("HI-FI MUSIC BOX", 4, 1);
    drawCentered(SONG_NAMES[currentSong], 17, 1);
    drawCentered(musicPlaying ? "[ PLAYING ]" : "[ PAUSED ]", 29, 1);
    for (int b = 0; b < 12; b++) {
      int h = musicPlaying ? (4 + ((int)(15.0f * (0.5f + 0.5f * sinf(now * 0.015f + b * 0.85f))))) : 3;
      display.fillRect(10 + b * 9, 60 - h, 6, h, SSD1306_WHITE);
    }
  }
  display.display();
}

// ==================== BUTTONS & SERIAL TEST CONSOLE ====================
Btn btnMode  = { BTN_MODE_PIN,  HIGH, 0, false };
Btn btnMusic = { BTN_MUSIC_PIN, HIGH, 0, false };

uint8_t pollBtn(Btn& b) {
  bool cur = digitalRead(b.pin);
  uint32_t now = millis();
  uint8_t ev = 0;
  if (b.last == HIGH && cur == LOW) { b.t0 = now; b.longDone = false; }
  else if (cur == LOW && !b.longDone && (now - b.t0 >= 650)) { b.longDone = true; ev = 2; }
  else if (b.last == LOW && cur == HIGH && !b.longDone && (now - b.t0 >= 35)) { ev = 1; }
  b.last = cur;
  return ev;
}

void printStatus() {
  Serial.println("\n=== CyberXmasTree V2.1 Status ===");
  Serial.printf("IDF: %d.%d | BLE: %s (%s)\n", ESP_IDF_VERSION_MAJOR, ESP_IDF_VERSION_MINOR, BLE_DEV_NAME, bleConnected ? "Connected" : "Advertising");
  Serial.printf("OLED(0x%02X): %s | I2S: %s | Effect: %d (%s) | Bri: %d | Vol: %d%%\n",
                OLED_I2C_ADDR, oledReady ? "OK" : "NOT FOUND", i2sReady ? "OK" : "ERR",
                currentEffect, EFFECT_NAMES[currentEffect], brightness, speakerVol);
  Serial.println("Type any BLE command over Serial (e.g. E:1, N:Alice, T:0,1, K:880, or 'info')");
}

void pollSerial() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  line.trim();
  if (line.length() == 0) return;
  if (line.equalsIgnoreCase("info") || line.equalsIgnoreCase("status")) {
    printStatus();
  } else {
    handleCommand(line);
  }
}

// ==================== SETUP & LOOP ====================
void setup() {
  Serial.begin(115200);
  delay(200); // Brief pause for USB CDC; never block so wall-charger boot is instant!

  pinMode(BTN_MODE_PIN, INPUT_PULLUP);
  pinMode(BTN_MUSIC_PIN, INPUT_PULLUP);

  prefs.begin("xmastree2", false);
  recipientName = prefs.getString("name", "FOR YOU");
  blessingText  = prefs.getString("msg",  "Merry Christmas!");
  currentEffect = prefs.getUChar("eff", 0);
  brightness    = prefs.getUChar("bri", 90);
  speakerVol    = prefs.getUChar("vol", 65);

  // Default warm festive custom paint palette
  for (int i = 0; i < LED_COUNT; i++) {
    customRGB[i][0] = (i == 0) ? 255 : ((i % 2) ? 255 : 40);
    customRGB[i][1] = (i == 0) ? 195 : ((i % 3) ? 210 : 50);
    customRGB[i][2] = (i == 0) ? 30  : ((i % 3 == 0) ? 255 : 40);
  }

  strip.begin();
  strip.setBrightness(brightness);
  strip.show();

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  oledReady = display.begin(SSD1306_SWITCHCAPVCC, OLED_I2C_ADDR);
  for (int i = 0; i < 14; i++) flakes[i] = { (float)random(0, 128), (float)random(0, 64), 0.4f + random(0, 10) * 0.08f };

  // Start Hi-Fi I2S Polyphonic Music Box synthesizer task
  initSynth();
  xTaskCreate(audioTask, "i2s_synth", 4096, NULL, 2, NULL);

  // Start Web Bluetooth GATT Server
  initBLE();

  // Optional auto-connect saved Wi-Fi for NTP clock
  String ssid = prefs.getString("ssid", "");
  if (ssid.length() > 0) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(ssid.c_str(), prefs.getString("pass", "").c_str());
    configTime(8 * 3600, 0, "ntp.aliyun.com", "pool.ntp.org");
  }

  printStatus();

  // Startup golden music-box arpeggio
  triggerChime(523.25f, 0.7f); delay(110);
  triggerChime(659.25f, 0.7f); delay(110);
  triggerChime(783.99f, 0.8f); delay(110);
  triggerChime(1046.5f, 0.9f);
}

uint32_t lastLedMs = 0, lastOledMs = 0;

void loop() {
  uint32_t now = millis();
  updateSequencer();
  pollSerial();

  uint8_t ev1 = pollBtn(btnMode);
  if (ev1 == 1) {
    ledsEnabled = true;
    currentEffect = (currentEffect + 1) % 8;
    prefs.putUChar("eff", currentEffect);
    triggerChime(880.0f, 0.4f);
    notifyState();
  } else if (ev1 == 2) {
    ledsEnabled = !ledsEnabled;
    notifyState();
  }

  uint8_t ev2 = pollBtn(btnMusic);
  if (ev2 == 1) {
    currentPage = (currentPage + 1) % (hasDoodle ? 5 : 4);
    notifyState();
  } else if (ev2 == 2) {
    musicPlaying = !musicPlaying;
    if (musicPlaying) { stepIdx = 0; nextStepMs = 0; currentSong = (currentSong + 1) % 4; }
    notifyState();
  }

  if (now - lastLedMs >= 25)  { lastLedMs  = now; renderLEDs(now); }
  if (now - lastOledMs >= 60) { lastOledMs = now; updateOLED(now); }
}
