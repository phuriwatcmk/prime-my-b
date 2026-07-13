---
topic: Pressure Sensors for Coffee Processing
phase: 1
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [iot, sensor, pressure, barometric, coffee-processing, anaerobic-fermentation, thailand, hardware]
related: [Liquid-pH-Sensors, Gas-VOC-Sensors, Temperature-Sensors]
---

# Pressure Sensors for Coffee Processing

> **Summary**: Anaerobic fermentation tanks accumulate CO2 as a byproduct of microbial respiration. Without monitoring, pressure can build to dangerous levels that risk tank rupture or sudden CO2 release when opened. A pressure sensor with a relief valve provides continuous tank pressure monitoring and automated safety alerts.

---

## Overview

Anaerobic coffee fermentation seals cherries (whole or depulped) in airtight containers for 48–120+ hours. As yeast and bacteria consume sugars in the mucilage, they produce CO2. In a sealed environment, this gas has nowhere to go, causing internal pressure to rise.

Two risks require pressure monitoring:
1. **Safety**: Tank pressure exceeding 1.5 bar (22 psi) can rupture plastic tanks or cause hazardous CO2 release when opened without ventilation. CO2 is heavier than air and can accumulate in enclosed spaces, creating an asphyxiation hazard.
2. **Quality**: Excessive pressure stresses yeast cells and can alter fermentation dynamics. Some producers intentionally release pressure at specific stages to modulate the fermentation profile.

For standard washed-process fermentation (open tanks), pressure monitoring is NOT needed. This sensor is only relevant for anaerobic and carbonic maceration methods.

---

## Sensor Comparison

| Model | Measures | Accuracy | Interface | Price (THB) | Best For |
|-------|----------|----------|-----------|-------------|----------|
| **BMP280** | Barometric pressure + temperature | ±1 hPa (±0.01 bar) | I2C / SPI | 70–175 | ⭐ Anaerobic tank pressure monitoring |
| **BME280** | Barometric pressure + temp + humidity | ±1 hPa (±0.01 bar) | I2C / SPI | 80–150 | Tank pressure + headspace humidity (3-in-1) |
| **MPX5010DP** | Differential pressure (0–10 kPa / 0–1.45 psi) | ±5% full scale | Analog (0–5V) | 525–1,050 | Direct tank pressure measurement with tube port |
| **MS5803** | Barometric pressure + temperature | ±1.5 hPa | I2C / SPI | 525–1,050 | Waterproof, high precision |

---

## Recommended Sensors

### BMP280 — Best Value for Anaerobic Tank Monitoring

| Attribute | Detail |
|-----------|--------|
| **Model** | BMP280 (Bosch) barometric pressure sensor |
| **Measurement Range** | 300–1,100 hPa |
| **Accuracy** | ±1 hPa (relative); ±0.01 bar |
| **Temperature Accuracy** | ±0.5°C |
| **Interface** | I2C or SPI |
| **Price in THB** | **70–175 THB** (breakout module) |
| **Where to Buy** | Shopee Thailand, Lazada, AliExpress, Cytron Thailand (Cytron breakout: ~390 THB) |

The BMP280 is a digital barometric pressure sensor originally designed for altitude measurement in drones and wearables. For anaerobic coffee fermentation, it is repurposed to measure the absolute pressure inside the sealed tank. As CO2 accumulates, the absolute pressure inside the tank rises above ambient atmospheric pressure. The BMP280 cannot measure gauge pressure directly, but by comparing tank pressure with a reference BMP280 outside the tank, the differential (CO2 overpressure) is calculated.

**Calculation**: `CO2_overpressure = P_tank_BMP280 − P_ambient_BMP280`

**Important limitations**:
- **Relative measurement only**: The BMP280 measures absolute barometric pressure. It cannot be connected to a tube/port for direct gauge pressure measurement. Use two BMP280 sensors (one inside tank, one outside) and compute the difference.
- **Pressure range**: The BMP280's range (300–1,100 hPa) covers normal atmospheric pressure variation (typically 950–1,050 hPa at farm elevations) plus CO2 overpressure up to ~50 hPa (~0.05 bar / ~0.7 psi). This is adequate for monitoring trend but may not capture peak overpressure in very active fermentations — consider the MPX5010DP for direct high-range measurement.
- **Not waterproof**: The BMP280 module must be in a sealed-but-vented enclosure inside the tank, or mounted externally with a tube connecting tank air to the sensor. (The sensor itself is not submersible.)

### BME280 — Combined Pressure + Humidity for Tank Headspace

| Attribute | Detail |
|-----------|--------|
| **Model** | BME280 (Bosch) |
| **Measures** | Barometric pressure + temperature + humidity (3-in-1) |
| **Humidity Accuracy** | ±3% RH |
| **Price in THB** | **80–150 THB** |
| **Where to Buy** | Shopee Thailand, Lazada |

The BME280 is the BMP280 with an added humidity sensor. For anaerobic tank monitoring, this is often the better choice because it also measures headspace humidity — high humidity in the tank headspace combined with pressure buildup can indicate an active, healthy fermentation. The BME280 is already documented in [[Temperature-Sensors]] as the weather station pick.

---

## Installation in Anaerobic Tank

1. **Sensor placement**: Mount the BMP280/BME280 module inside the tank, in the headspace above the cherries/liquid. Do NOT submerge. Use a small waterproof enclosure with a gas-permeable vent (Gore-Tex membrane) to equalize pressure while keeping liquid out.
2. **Reference sensor**: Mount a second BMP280 outside the tank (at ambient pressure) to compute CO2 overpressure. This second sensor can be the same unit used for weather station monitoring.
3. **Cable routing**: Drill a hole in the tank lid and pass sensor wires through a cable gland or bulkhead fitting. Seal with silicone to maintain tank airtightness.
4. **Pressure relief valve**: Install a mechanical pressure relief valve on the tank (set to 1.5–2.0 bar) as a physical safety backup independent of the IoT system. Sensors can fail; the relief valve cannot.
5. **CO2 safety**: Position the tank in a well-ventilated area. If indoors, install a CO2 safety alarm. CO2 is heavier than air and can pool in low areas.

---

## Alert Thresholds for Anaerobic Fermentation

| Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-----------|----------------|-------------------|----------------|----------|
| CO2 overpressure (tank − ambient) | < 10 hPa | 10–15 hPa | > 15 hPa | Manually release pressure via valve; check pH |
| Absolute tank pressure trend | Rising steadily | Flat for >12 hours (stalled) | Rapid rise >5 hPa/hr | Stalled: check temperature. Rapid: release pressure, assess microbial activity |
| Tank headspace RH (BME280 only) | 80–95% | > 95% (condensation risk) | < 70% (dry — possible leak) | Check tank seal integrity |

> **Critical Safety Rule**: If a mechanical pressure gauge (analog backup) shows >1.5 bar AND the IoT pressure sensor is not reporting (dead battery, lost connection), do NOT open the tank until the mechanical relief valve has been activated. CO2 buildup is dangerous.

---

## Related Topics

- [[Temperature-Sensors]] — BME280 is the combined temp+humidity+pressure sensor
- [[Liquid-pH-Sensors]] — Primary fermentation monitoring metric
- [[Gas-VOC-Sensors]] — VOC monitoring for off-flavor detection
- [[Sensor-Calibration-Field-Guide]] — Calibration procedures

---

*Last updated: 2026-07-13*
