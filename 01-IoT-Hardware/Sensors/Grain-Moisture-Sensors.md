---
topic: Grain Moisture Sensors for Coffee Drying
phase: 1
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [iot, sensor, moisture, grain, coffee-processing, drying, thailand, hardware]
related: [Soil-Moisture-Sensors, Temperature-Sensors, Humidity-Sensors, Rainfall-Sensors]
---

# Grain Moisture Sensors for Coffee Drying

> **Summary**: Unlike soil moisture sensors that measure volumetric water content in soil, grain moisture sensors measure the internal moisture content of coffee beans during the drying stage. Drying is the second most critical stage for IoT monitoring — controlling bean moisture from ~55% down to a target of 10–12% prevents mold, case hardening, and over-drying.

---

## Overview

After fermentation and washing (or directly after depulping for natural/honey process), coffee beans contain approximately 50–55% moisture by weight. They must be dried to a target moisture content of 10–12% for exportable green coffee. The drying process typically takes 7–21 days on raised beds (sun-dried) or 24–48 hours in mechanical dryers.

Measuring bean moisture content (MC) is fundamentally different from measuring soil moisture:
- **Soil moisture sensors** measure volumetric water content (VWC) in a porous medium using capacitance or resistivity between two electrodes. They output 0–100% VWC.
- **Grain moisture sensors** measure the moisture content of individual beans or small bean samples by measuring electrical resistance or capacitance between two pins/probes inserted into the bean mass. They output % MC on a wet-weight or dry-weight basis.

For coffee processing IoT, the goal is to monitor the moisture trajectory during drying and trigger alerts when the target range is reached or when dangerous conditions (over-drying below 9%, under-drying above 12.5%) are detected.

---

## Sensor Comparison

| Model / Type | Accuracy | Interface | Price (THB) | Best For |
|-------------|----------|-----------|-------------|----------|
| **Pin-type resistive probe** (generic) | ±1–2% MC | Analog (resistance) | 175–525 | ⭐ Continuous drying bed monitoring (budget) |
| **Capacitive grain moisture sensor** | ±1–2% MC | Analog / I2C | 350–900 | Non-invasive, no bean piercing |
| **Portable grain moisture meter** (handheld) | ±0.5% MC | Standalone (LCD) | 700–3,500 | Periodic spot-checks; calibration reference |
| **In-bin moisture cable** (industrial) | ±0.5% MC | RS485 / 4–20mA | 7,000–20,000+ | Large-scale mechanical dryer integration |

---

## Recommended Sensors

### Pin-Type Resistive Probe — Best Value for Drying Bed IoT

| Attribute | Detail |
|-----------|--------|
| **Type** | Two-pin resistive moisture probe |
| **Measurement Principle** | Electrical resistance between two metal pins inserted into bean sample — resistance decreases as moisture increases |
| **Accuracy** | ±1–2% MC (after calibration against reference meter) |
| **Output** | Analog voltage (via voltage divider with known resistor) or resistance value |
| **Interface** | Analog pin on ESP32 (ADC) |
| **Price in THB** | **175–525 THB** |
| **Where to Buy** | Shopee Thailand, Lazada (search: "grain moisture sensor probe"), AliExpress |

Pin-type probes are the most practical IoT-compatible option for coffee drying beds. Two stainless steel pins are inserted into a representative bean sample, and the resistance between them is measured. This resistance correlates inversely with moisture content: wet beans (55% MC) show low resistance (~10–100 kΩ), while dry beans (10–12% MC) show high resistance (~1–10 MΩ).

**Important limitations**:
- **Requires bean-specific calibration**: Coffee bean resistance-vs-moisture curves differ from rice, corn, or wheat. Calibrate against a known reference (portable grain moisture meter or oven-dry method) using your specific coffee variety and processing method.
- **Temperature-dependent**: Resistance changes with bean temperature. For accurate readings, measure bean temperature simultaneously (DS18B20 probe) and apply temperature compensation.
- **Sample-dependent**: Readings vary based on bean size, density, and how firmly the pins contact the bean surface. Take multiple readings (3–5 per measurement) and average.
- **Not submersible**: The probe electronics must stay dry. Only the pin tips contact the beans.

### Portable Grain Moisture Meter — Calibration Reference

| Attribute | Detail |
|-----------|--------|
| **Type** | Handheld digital moisture meter with built-in calibration curves |
| **Accuracy** | ±0.5% MC |
| **Price in THB** | **700–3,500 THB** |
| **Where to Buy** | Shopee Thailand (search: "grain moisture meter coffee"), Lazada, agricultural supply stores |

A portable meter serves as the calibration reference for IoT pin-type probes. Models with a "coffee" calibration curve are preferred. If the meter does not have a coffee-specific setting, use the "bean/legume" or "general grain" setting and verify against the oven-dry method (weigh sample → dry at 105°C for 24 hours → weigh again → calculate MC%).

---

## Calibration

### Two-Point Calibration Method

| Step | Procedure |
|------|-----------|
| 1 | Take a bean sample and measure MC with portable reference meter. Record value (e.g., 25% MC). |
| 2 | Insert IoT pin-type probe into the same sample. Record raw ADC reading or resistance. |
| 3 | Repeat steps 1–2 with a drier sample (e.g., beans at 12% MC from a nearly-finished batch). |
| 4 | Plot the two (MC%, resistance) points and derive the calibration equation (typically logarithmic: MC% = a × ln(resistance) + b). |
| 5 | Validate with a third sample at a different moisture level. |

**Calibration interval**: Once per harvest season, or when switching coffee varieties.

---

## Installation on Drying Bed

1. **Sample selection**: Select a representative sub-sample of 10–20 beans from the drying bed. Avoid selecting only surface beans — dig to mid-depth for a representative sample.
2. **Measurement technique**: Insert probe pins firmly into the bean sample. Take 3–5 readings from different angles and average.
3. **Measurement frequency**: Every 2–4 hours during active drying (more frequent in mechanical dryers; less in slow sun-drying).
4. **Placement**: Do not leave the probe permanently embedded in the drying bed — the sensor body is not weatherproof and will degrade. Take periodic measurements from a removable sample.
5. **Weatherproofing**: Store the probe and ESP32 in a weatherproof enclosure on a post near the drying bed. Remove probe after each measurement session.

---

## Alert Thresholds for Coffee Drying

| Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-----------|----------------|-------------------|----------------|----------|
| Bean moisture content | 10–12% MC | 12–14% or 9–10% MC | > 14% or < 9% MC | Adjust drying time/conditions |
| Drying rate | 0.5–1.5% MC/hr | < 0.3% or > 2% MC/hr | > 3% MC/hr (case hardening risk) | Adjust bed depth, shade, or airflow |
| Bean surface temperature | < 35°C | 35–40°C | > 40°C (case hardening) | Add shade; reduce bed depth |

> **Combined Alert Rule**: Bean surface temp > 40°C AND drying rate > 2% MC/hr = high probability of case hardening. Immediate action: shade bed, increase turning frequency, reduce depth to 3–5 cm.

---

## Related Topics

- [[Soil-Moisture-Sensors]] — Volumetric water content in soil (different measurement principle)
- [[Temperature-Sensors]] — DS18B20 for bean temperature during drying
- [[Humidity-Sensors]] — Ambient RH monitoring on drying bed
- [[Rainfall-Sensors]] — Rain detection for covering beds
- [[Sensor-Calibration-Field-Guide]] — Calibration procedures

---

*Last updated: 2026-07-13*
