---
topic: Vibration Sensors for Coffee Processing Machinery
phase: 1
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [iot, sensor, vibration, acoustic, coffee-processing, depulper, huller, machinery, thailand, hardware]
related: [Temperature-Sensors, Microcontroller-Comparison]
---

# Vibration Sensors for Coffee Processing Machinery

> **Summary**: Depulpers and hullers are the two mechanical workhorses of coffee processing. Incorrect machine settings — too-tight depulper gaps or worn huller plates — cause bean cracking, chipping, and breakage that directly reduces yield. Vibration sensors provide an indirect but cost-effective way to detect machine malfunction before it damages an entire batch.

---

## Overview

Coffee processing machinery operates under high mechanical stress:
- **Depulpers** squeeze cherries between a rotating drum and a fixed plate, separating pulp from parchment. If the gap is too tight, beans crack. If too loose, pulp remains. Worn plates produce inconsistent results.
- **Hullers** (dry mills) remove the parchment layer from dried beans. If beans enter the huller too dry (<9% moisture), they shatter. If the huller gap is misaligned, parchment remains on the bean surface.

Vibration sensors detect abnormal machine operation by measuring changes in the vibration frequency and amplitude pattern. A well-calibrated depulper produces a consistent vibration signature. When plates wear, cherries jam, or the gap drifts, the vibration pattern changes in detectable ways.

**Important caveat**: Vibration monitoring is an **indirect** quality indicator. It detects machine problems but does not directly measure bean damage. It is best paired with periodic visual inspection of output beans and weight-logging of pulp vs. parchment ratios. For this reason, vibration sensors are classified as **Phase 3** (deferred) in the [IoT Sensor Phased Deployment Strategy](../../04-Farmer-Knowledge/Processing-Weight-Loss-IoT-Risk/IoT-Sensor-Phased-Deployment-Strategy.md) — deploy only after Phase 1 (drying, fermentation, reception) and Phase 2 (storage) are operational.

---

## Sensor Comparison

| Model / Type | Measures | Interface | Price (THB) | Best For |
|-------------|----------|-----------|-------------|----------|
| **SW-420** (vibration switch) | Binary vibration detection (yes/no) | Digital (HIGH/LOW) | 35–70 | ⭐ Simple abnormal-vibration alert |
| **Piezo vibration sensor** (analog) | Vibration amplitude (relative) | Analog (0–5V) | 35–90 | Continuous vibration amplitude monitoring |
| **ADXL345** (3-axis accelerometer) | Acceleration in X, Y, Z axes | I2C / SPI | 105–210 | Detailed vibration signature analysis |
| **MPU-6050** (6-axis gyro+accelerometer) | Acceleration + angular velocity | I2C | 105–175 | Full motion tracking |
| **Industrial IEPE accelerometer** | Precision vibration (mm/s, g) | IEPE (requires signal conditioner) | 3,500–17,500+ | Industrial predictive maintenance |

---

## Recommended Sensors

### SW-420 Vibration Switch — Simplest Approach

| Attribute | Detail |
|-----------|--------|
| **Model** | SW-420 vibration switch module |
| **Type** | Spring-based mechanical vibration switch |
| **Output** | Digital: HIGH when vibration detected, LOW when stable |
| **Sensitivity** | Adjustable via onboard potentiometer |
| **Interface** | Digital GPIO pin on ESP32 |
| **Price in THB** | **35–70 THB** |
| **Where to Buy** | Shopee Thailand, Lazada |

The SW-420 is the simplest and cheapest vibration sensor. It contains a spring inside a metal tube — when vibration exceeds the threshold, the spring contacts the tube wall and closes the circuit. The onboard potentiometer adjusts sensitivity. For coffee processing, it can detect gross abnormalities: a jammed depulper (no vibration), an unbalanced drum (erratic vibration), or a running machine that should be idle.

**Limitations**: Binary output only (on/off). Cannot measure vibration intensity, frequency, or pattern. Best used as a machine-running indicator and gross anomaly detector, not for detailed diagnostics.

### Piezo Analog Vibration Sensor — Better for Trend Monitoring

| Attribute | Detail |
|-----------|--------|
| **Type** | Piezoelectric ceramic element |
| **Output** | Analog voltage proportional to vibration amplitude |
| **Interface** | Analog pin on ESP32 (ADC) |
| **Price in THB** | **35–90 THB** |
| **Where to Buy** | Shopee Thailand, Lazada |

A piezo element generates voltage when mechanically deformed. Mounted on a depulper or huller housing, it produces an analog signal whose amplitude correlates with machine vibration intensity. ESP32 ADC reads this signal and can track trends over time: a gradually increasing vibration baseline suggests plate wear; a sudden spike suggests a jam or foreign object.

**Limitations**: Output is uncalibrated relative voltage, not absolute vibration units (mm/s or g). Temperature-sensitive. Requires mounting with firm mechanical contact (epoxy or screw-down).

### ADXL345 3-Axis Accelerometer — Detailed Diagnostics

| Attribute | Detail |
|-----------|--------|
| **Model** | ADXL345 (Analog Devices) |
| **Measures** | Acceleration on X, Y, Z axes (±2g, ±4g, ±8g, ±16g ranges) |
| **Resolution** | 10-bit (4 mg/LSB at ±2g) |
| **Interface** | I2C or SPI |
| **Price in THB** | **105–210 THB** |
| **Where to Buy** | Shopee Thailand, Lazada, AliExpress |

For deployments where detailed vibration diagnostics matter (multi-farm cooperative mills, central processing stations), the ADXL345 provides 3-axis acceleration data. This enables frequency-domain analysis (FFT on ESP32 or post-processing) to identify specific fault frequencies associated with:
- Unbalanced drum (once-per-revolution peak)
- Bearing wear (high-frequency noise floor)
- Gear mesh problems (tooth-passing frequency)

This level of analysis requires more complex firmware and data processing but is the standard approach for industrial predictive maintenance.

---

## Installation on Processing Machinery

1. **Mounting location**: Attach the sensor to the machine housing as close as possible to the rotating assembly (drum bearing housing for depulper; huller shaft housing for huller). Use epoxy, screw mounting, or strong double-sided tape. The sensor must have firm mechanical coupling to the machine — loose mounting attenuates vibration and produces false-low readings.
2. **Cable routing**: Route sensor wires away from moving parts (belts, pulleys, rotating shafts). Use cable conduits or tie-downs.
3. **Waterproofing**: Depulpers operate in a wet environment (cherry juice, wash water). Enclose the sensor and ESP32 in an IP65 enclosure. Use cable glands for wire entry.
4. **Power**: Machine-mounted sensors can use the same power source as the machine (if 5V USB available) or a dedicated battery. Vibration monitoring is periodic (only when machine is running), so battery life is typically good.
5. **Baseline recording**: Run the machine with a known-good configuration and record 60 seconds of baseline vibration data. This becomes the reference pattern for anomaly detection.

---

## Alert Thresholds for Coffee Processing Machinery

| Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-----------|----------------|-------------------|----------------|----------|
| SW-420 output pattern | Regular on/off matching machine duty cycle | Continuous HIGH (stuck on) or continuous LOW (machine off but should be running) | — | Inspect machine for jam or power failure |
| Piezo analog (trend vs. baseline) | Within 20% of baseline amplitude | 20–50% above baseline | > 50% above baseline (sustained) | Check depulper gap; inspect plates for wear; check bean moisture before hulling |
| Machine runtime without vibration | — | — | Vibration absent for >30 seconds when machine power is ON | Emergency stop; clear jam |

> **Note**: Vibration thresholds are highly machine-specific. A small 1 HP depulper and a large 10 HP cooperative-mill huller have completely different vibration signatures. Baseline calibration per machine is essential.

---

## Related Topics

- [[Microcontroller-Comparison]] — ESP32 selection for machine-mounted nodes
- [[Temperature-Sensors]] — Paired temperature monitoring (overheating motors)
- [[Sensor-Calibration-Field-Guide]] — Baseline recording procedures

---

*Last updated: 2026-07-13*
