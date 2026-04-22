#include <WiFi.h>
#include <HTTPClient.h>
#include <TinyGPS++.h>

// ================= SMMS API =================
const char WIFI_SSID[] = "YOUR_WIFI_SSID";
const char WIFI_PASSWORD[] = "YOUR_WIFI_PASSWORD";
const char API_BASE_URL[] = "http://192.168.1.13:5000/api";
const char DEVICE_KEY[] = "smartmanhole-device-key";
const char SENSOR_ID[] = "SENSOR001";
const char MANHOLE_LOCATION[] = "Main Road Manhole 1";

const unsigned long CLOUD_UPDATE_INTERVAL = 10000UL;
const unsigned long SMS_INTERVAL = 60000UL;
const float MANHOLE_DEPTH_CM = 150.0;

// ================= RS485 =================
#define MAX485_RE_DE 4
#define RXD_RS485 25
#define TXD_RS485 26

#define SLAVE_ID 0x01
#define TIMEOUT 300
#define RETRY_COUNT 3

byte request[] = {SLAVE_ID, 0x04, 0x00, 0x01, 0x00, 0x02, 0x20, 0x0B};

// ================= ULTRASONIC =================
#define TRIG 5
#define ECHO 18
#define DISTANCE_ALERT_CM 21.0

// ================= SIM800 =================
#define RXD2 16
#define TXD2 17
const char PHONE_NUMBER[] = "+918112801708";

// ================= GPS =================
#define GPS_RX 33
TinyGPSPlus gps;

// ================= GAS SENSORS =================
#define MQ135_PIN 34
#define MQ2_PIN 35

#define MQ2_WARNING 500
#define MQ2_DANGER 550

#define MQ135_WARNING 400
#define MQ135_DANGER 450

// ================= VARIABLES =================
double latitude = 0.0;
double longitude = 0.0;
bool gpsValid = false;

float temperature = -999;
float humidity = -999;
float lastValid = -1;

int mq135Value = 0;
int mq2Value = 0;

unsigned long lastStatusTime = 0;
unsigned long lastCloudUploadTime = 0;

// ===== CRC =====
uint16_t modbusCRC(byte *buf, int len) {
  uint16_t crc = 0xFFFF;
  for (int pos = 0; pos < len; pos++) {
    crc ^= (uint16_t)buf[pos];
    for (int i = 0; i < 8; i++) {
      if (crc & 0x0001) {
        crc >>= 1;
        crc ^= 0xA001;
      } else {
        crc >>= 1;
      }
    }
  }
  return crc;
}

// ===== ULTRASONIC =====
float getDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(5);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long duration = pulseIn(ECHO, HIGH, 30000);
  if (duration == 0) return -1;

  return duration * 0.034 / 2.0;
}

// ===== SIM800 HELPERS =====
void flushSIM() {
  while (Serial2.available()) {
    Serial2.read();
  }
}

bool waitOK(int timeout = 3000) {
  String resp = "";
  unsigned long startTime = millis();

  while (millis() - startTime < (unsigned long)timeout) {
    while (Serial2.available()) {
      char c = Serial2.read();
      resp += c;

      if (resp.indexOf("OK") != -1) return true;
      if (resp.indexOf("ERROR") != -1) return false;

      if (resp.length() > 120) {
        resp.remove(0, 60);
      }
    }
    delay(1);
  }

  return false;
}

bool waitForPrompt() {
  unsigned long startTime = millis();

  while (millis() - startTime < 7000) {
    if (Serial2.available()) {
      if (Serial2.read() == '>') return true;
    }
    delay(1);
  }

  return false;
}

bool sendSMS(const String &message) {
  flushSIM();

  Serial2.println("AT");
  if (!waitOK(2000)) return false;

  Serial2.println("AT+CMGF=1");
  if (!waitOK(2000)) return false;

  Serial2.print("AT+CMGS=\"");
  Serial2.print(PHONE_NUMBER);
  Serial2.println("\"");
  if (!waitForPrompt()) return false;

  Serial2.print(message);
  delay(500);
  Serial2.write(26);

  return waitOK(10000);
}

// ===== GAS STATUS =====
const char* gasStatus(int value, int warningLevel, int dangerLevel) {
  if (value >= dangerLevel) return "DANGER";
  if (value >= warningLevel) return "WARNING";
  return "NORMAL";
}

int scaleGasLevel(int value, int warningLevel, int dangerLevel) {
  if (value <= 0) return 0;

  if (value < warningLevel) {
    return map(value, 0, warningLevel, 0, 19);
  }

  if (value < dangerLevel) {
    return map(value, warningLevel, dangerLevel, 20, 39);
  }

  int capped = min(value, dangerLevel + 200);
  return map(capped, dangerLevel, dangerLevel + 200, 40, 60);
}

int combinedGasLevel() {
  int mq2Risk = scaleGasLevel(mq2Value, MQ2_WARNING, MQ2_DANGER);
  int mq135Risk = scaleGasLevel(mq135Value, MQ135_WARNING, MQ135_DANGER);
  return max(mq2Risk, mq135Risk);
}

float waterLevelCm() {
  if (lastValid <= 0) return -1;
  return max(0.0f, MANHOLE_DEPTH_CM - lastValid);
}

const char* lidStatusValue() {
  return "Closed";
}

// ===== GPS =====
void readGPS() {
  Serial1.end();
  Serial1.begin(9600, SERIAL_8N1, GPS_RX, -1);

  unsigned long gpsStart = millis();
  while (millis() - gpsStart < 1000) {
    while (Serial1.available()) {
      gps.encode(Serial1.read());
    }
    delay(1);
  }

  gpsValid = gps.location.isValid() && gps.location.age() < 60000;
  if (gpsValid) {
    latitude = gps.location.lat();
    longitude = gps.location.lng();
  }

  Serial1.end();
  Serial1.begin(9600, SERIAL_8N1, RXD_RS485, TXD_RS485);
}

// ===== RS485 =====
bool readModbusSensor() {
  temperature = -999;
  humidity = -999;

  for (int attempt = 0; attempt < RETRY_COUNT; attempt++) {
    while (Serial1.available()) {
      Serial1.read();
    }

    digitalWrite(MAX485_RE_DE, HIGH);
    delay(3);

    Serial1.write(request, sizeof(request));
    Serial1.flush();
    delay(3);

    digitalWrite(MAX485_RE_DE, LOW);
    delay(3);

    unsigned long startTime = millis();
    while (millis() - startTime < TIMEOUT) {
      if (Serial1.available() >= 9) break;
      delay(1);
    }

    if (Serial1.available() >= 9) {
      byte resp[9];
      for (int i = 0; i < 9; i++) {
        resp[i] = Serial1.read();
      }

      uint16_t receivedCRC = (resp[8] << 8) | resp[7];
      uint16_t calculatedCRC = modbusCRC(resp, 7);

      if (receivedCRC == calculatedCRC && resp[1] == 0x04 && resp[2] == 0x04) {
        temperature = ((resp[3] << 8) | resp[4]) / 10.0;
        humidity = ((resp[5] << 8) | resp[6]) / 10.0;
        return true;
      }
    }

    delay(100);
  }

  return false;
}

// ===== DISTANCE =====
bool readDistanceSensor() {
  float sum = 0;
  int count = 0;

  for (int i = 0; i < 3; i++) {
    float d = getDistance();
    if (d > 0) {
      sum += d;
      count++;
    }
    delay(50);
  }

  if (count > 0) {
    lastValid = sum / count;
    return true;
  }

  lastValid = -1;
  return false;
}

// ===== GAS =====
void readGasSensors() {
  mq135Value = analogRead(MQ135_PIN);
  mq2Value = analogRead(MQ2_PIN);
}

// ===== LOCATION =====
void appendLocation(String &msg) {
  if (gpsValid) {
    msg += "Location:\nhttps://maps.google.com/?q=";
    msg += String(latitude, 6);
    msg += ",";
    msg += String(longitude, 6);
    msg += "\n";
  }
}

bool ensureWiFi() {
  if (WiFi.status() == WL_CONNECTED) {
    return true;
  }

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) {
    delay(500);
    Serial.print(".");
  }

  return WiFi.status() == WL_CONNECTED;
}

String buildTelemetryPayload() {
  String payload = "{";
  payload += "\"manholeLocation\":\"" + String(MANHOLE_LOCATION) + "\"";
  payload += ",\"gasLevel\":" + String(combinedGasLevel());
  payload += ",\"mq135Value\":" + String(mq135Value);
  payload += ",\"mq2Value\":" + String(mq2Value);
  payload += ",\"lidStatus\":\"" + String(lidStatusValue()) + "\"";
  payload += ",\"gpsValid\":" + String(gpsValid ? "true" : "false");

  if (lastValid > 0) {
    payload += ",\"distanceCm\":" + String(lastValid, 2);
    payload += ",\"waterLevel\":" + String(waterLevelCm(), 2);
  }

  if (temperature > -100) {
    payload += ",\"temperature\":" + String(temperature, 1);
  }

  if (humidity > -100) {
    payload += ",\"humidity\":" + String(humidity, 1);
  }

  if (gpsValid) {
    payload += ",\"location\":{\"lat\":";
    payload += String(latitude, 6);
    payload += ",\"lng\":";
    payload += String(longitude, 6);
    payload += "}";
  }

  payload += ",\"deviceAlerts\":[";

  bool firstAlert = true;
  if (lastValid > 0 && lastValid < DISTANCE_ALERT_CM) {
    payload += "\"Water level near overflow threshold\"";
    firstAlert = false;
  }

  if (mq135Value >= MQ135_DANGER) {
    if (!firstAlert) payload += ",";
    payload += "\"MQ135 danger\"";
    firstAlert = false;
  } else if (mq135Value >= MQ135_WARNING) {
    if (!firstAlert) payload += ",";
    payload += "\"MQ135 warning\"";
    firstAlert = false;
  }

  if (mq2Value >= MQ2_DANGER) {
    if (!firstAlert) payload += ",";
    payload += "\"MQ2 danger\"";
    firstAlert = false;
  } else if (mq2Value >= MQ2_WARNING) {
    if (!firstAlert) payload += ",";
    payload += "\"MQ2 warning\"";
  }

  payload += "]";
  payload += "}";

  return payload;
}

bool uploadToSMMS() {
  if (!ensureWiFi()) {
    Serial.println("WiFi not connected");
    return false;
  }

  HTTPClient http;
  String url = String(API_BASE_URL) + "/sensors/" + String(SENSOR_ID) + "/reading";
  String payload = buildTelemetryPayload();

  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", DEVICE_KEY);

  int httpCode = http.POST(payload);
  bool ok = httpCode > 0 && httpCode < 300;

  Serial.print("SMMS POST code: ");
  Serial.println(httpCode);

  if (httpCode > 0) {
    Serial.println(http.getString());
  } else {
    Serial.println(http.errorToString(httpCode));
  }

  http.end();
  return ok;
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);

  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  pinMode(MQ135_PIN, INPUT);
  pinMode(MQ2_PIN, INPUT);
  analogReadResolution(12);

  Serial2.begin(115200, SERIAL_8N1, RXD2, TXD2);
  Serial1.begin(9600, SERIAL_8N1, RXD_RS485, TXD_RS485);

  pinMode(MAX485_RE_DE, OUTPUT);
  digitalWrite(MAX485_RE_DE, LOW);

  WiFi.mode(WIFI_STA);
  ensureWiFi();

  delay(5000);
  Serial.println("System Ready...");

  lastStatusTime = millis();
  lastCloudUploadTime = millis();
}

// ================= LOOP =================
void loop() {
  readGPS();
  readModbusSensor();
  readGasSensors();
  readDistanceSensor();

  bool distanceAlert = (lastValid > 0 && lastValid < DISTANCE_ALERT_CM);

  bool mq2Warning = (mq2Value >= MQ2_WARNING);
  bool mq2Danger = (mq2Value >= MQ2_DANGER);

  bool mq135Warning = (mq135Value >= MQ135_WARNING);
  bool mq135Danger = (mq135Value >= MQ135_DANGER);

  bool anyAlert = distanceAlert || mq2Warning || mq135Warning;

  Serial.println();
  Serial.println("SYSTEM DATA");
  Serial.println("----------------------");
  Serial.print("Temp: "); Serial.println(temperature);
  Serial.print("Hum : "); Serial.println(humidity);
  Serial.print("Dist: "); Serial.println(lastValid);
  Serial.print("Water Level: "); Serial.println(waterLevelCm());
  Serial.print("SMMS Gas Level: "); Serial.println(combinedGasLevel());

  Serial.print("MQ135: ");
  Serial.print(mq135Value);
  Serial.print("  Status: ");
  Serial.println(gasStatus(mq135Value, MQ135_WARNING, MQ135_DANGER));

  Serial.print("MQ2  : ");
  Serial.print(mq2Value);
  Serial.print("  Status: ");
  Serial.println(gasStatus(mq2Value, MQ2_WARNING, MQ2_DANGER));

  Serial.print("Lat  : "); Serial.println(latitude, 6);
  Serial.print("Lon  : "); Serial.println(longitude, 6);
  Serial.println("----------------------");

  if (millis() - lastCloudUploadTime >= CLOUD_UPDATE_INTERVAL) {
    lastCloudUploadTime = millis();

    if (uploadToSMMS()) {
      Serial.println("SMMS synced successfully");
    } else {
      Serial.println("SMMS sync failed");
    }
  }

  if (millis() - lastStatusTime >= SMS_INTERVAL) {
    lastStatusTime = millis();

    String msg = "STATUS UPDATE\n";
    msg += "Temp: " + String(temperature) + "\n";
    msg += "Hum: " + String(humidity) + "\n";
    msg += "Dist: " + String(lastValid) + "\n";
    msg += "Water: " + String(waterLevelCm()) + "\n";
    msg += "Gas: " + String(combinedGasLevel()) + "\n";

    msg += "MQ135: ";
    msg += String(mq135Value);
    msg += " (";
    msg += gasStatus(mq135Value, MQ135_WARNING, MQ135_DANGER);
    msg += ")\n";

    msg += "MQ2: ";
    msg += String(mq2Value);
    msg += " (";
    msg += gasStatus(mq2Value, MQ2_WARNING, MQ2_DANGER);
    msg += ")\n";

    msg += "ALERT: ";
    msg += anyAlert ? "YES\n" : "NO\n";

    if (distanceAlert) {
      msg += "Distance Alert\n";
    }

    if (mq135Danger) {
      msg += "MQ135: DANGER\n";
    } else if (mq135Warning) {
      msg += "MQ135: WARNING\n";
    }

    if (mq2Danger) {
      msg += "MQ2: DANGER\n";
    } else if (mq2Warning) {
      msg += "MQ2: WARNING\n";
    }

    appendLocation(msg);

    if (sendSMS(msg)) {
      Serial.println("SMS sent successfully");
    } else {
      Serial.println("SMS failed");
    }
  }

  delay(2000);
}
