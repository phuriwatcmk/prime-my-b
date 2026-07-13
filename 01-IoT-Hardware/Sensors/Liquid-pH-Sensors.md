---
topic: Liquid pH Sensors for Coffee Processing
phase: 1
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [iot, sensor, pH, liquid, coffee-processing, fermentation, thailand, hardware]
related: [Soil-pH-Sensors, Temperature-Sensors, Grain-Moisture-Sensors, Gas-VOC-Sensors]
---

# Liquid pH Sensors for Coffee Processing

> **Summary**: Monitoring pH during coffee fermentation is the single highest-impact IoT intervention for washed-process quality control. This document covers liquid-submersion pH probes suitable for continuous or periodic monitoring of fermentation tank conditions, where pH drops from ~5.5 to a target of 3.8–4.2 over 12–72 hours.

---

## Overview

Unlike soil pH sensors (which measure pH at a single point in time and cannot be left buried), **liquid pH sensors** are designed for continuous submersion in fermentation tanks. During coffee fermentation, naturally occurring enzymes and bacteria (primarily lactic acid bacteria and yeasts) break down the mucilage layer, producing organic acids that lower the pH. The target endpoint pH depends on the desired cup profile:

| Fermentation Type | Starting pH | Target pH | Typical Duration |
|-------------------|-------------|-----------|-----------------|
| Washed (standard) | 5.5–6.0 | 3.8–4.2 | 12–48 hours |
| Washed (extended) | 5.5–6.0 | 3.5–3.8 | 48–72 hours |
| Anaerobic | 5.5–6.0 | 3.0–3.8 | 48–120+ hours |

If pH drops below 3.5 (washed) or 3.0 (anaerobic), over-fermentation produces sour, vinegar-like off-flavors that can render an entire batch unsellable. Real-time pH monitoring with IoT alerting prevents this.

---

## Sensor Comparison

| Model | Accuracy | Interface | Price (THB) | Best For |
|-------|----------|-----------|-------------|----------|
| **4502C analog pH probe kit** | ±0.1 pH | Analog (0–5V) | 350–900 | ⭐ Continuous fermentation tank monitoring |
| **DFRobot SEN0161-V2** (Gravity Analog pH Kit V2) | ±0.1 pH | Analog (Gravity connector) | 1,200–1,800 | Easier wiring, better build quality |
| **Atlas Scientific EZO-pH** | ±0.002 pH (circuit) | I2C / UART | 3,000–6,000 | Research-grade, data logging precision |
| **RS485 Industrial pH Sensor** | Varies by model | RS485 Modbus | 1,500–3,000 | Industrial, waterproof housing, long cable runs |
| **Portable pH pen** (handheld) | ±0.01–0.1 pH | Standalone | 300–2,000 | Periodic spot-checks (no MCU needed) |

---

## Recommended Sensors

### 4502C Analog pH Probe Kit — Best Value for Fermentation Tanks

| Attribute | Detail |
|-----------|--------|
| **Model** | 4502C pH sensor module + BNC pH electrode |
| **Measurement Range** | pH 0–14 |
| **Accuracy** | ±0.1 pH (after calibration) |
| **Output** | Analog 0–5V (linear to pH) |
| **Interface** | Analog pin on ESP32 (ADC) |
| **Price in THB** | **350–900 THB** (kit with probe + signal conditioning board) |
| **Where to Buy** | Shopee Thailand, Lazada, AliExpress |

The 4502C is the most cost-effective option for continuous fermentation tank monitoring. The kit includes a glass-bulb pH electrode (BNC connector) and an analog signal conditioning board that amplifies the probe's millivolt output to a 0–5V range readable by ESP32 ADC. The board includes an offset potentiometer for calibration.

**Important limitations**:
- The glass electrode must be kept **wet at all times** — store in KCl storage solution (3M KCl) when not in use. Never let the glass bulb dry out.
- Electrodes have a finite lifespan: typically 12–18 months with proper care, shorter in high-temperature or high-organic-load environments.
- The analog signal conditioning board uses a single-supply op-amp (LM358), which means readings near pH 7.0 are most linear; readings at extreme pH values (<2 or >12) may have reduced accuracy.
- Must be **calibrated before each batch** using standard buffer solutions (pH 4.01 and pH 7.00).

### DFRobot SEN0161-V2 — Better Build Quality

| Attribute | Detail |
|-----------|--------|
| **Model** | DFRobot Gravity Analog pH Sensor Kit V2 |
| **Measurement Range** | pH 0–14 |
| **Accuracy** | ±0.1 pH at 25°C |
| **Output** | Analog (Gravity 3-pin connector) |
| **Price in THB** | **1,200–1,800 THB** |
| **Where to Buy** | AliExpress, ThaiEasyElec |

The DFRobot kit uses the same probe technology as the 4502C but with a higher-quality signal conditioning board, better documentation, and the Gravity connector system that simplifies wiring to ESP32. The board includes built-in temperature compensation circuitry. Worth the premium for deployments where reliability is critical.

---

## Calibration

Liquid pH probes **must be calibrated before each fermentation batch**. Drift is faster than soil pH probes due to continuous submersion in organic-acid-rich, microbially active liquid.

| Step | Buffer Solution | Procedure |
|------|----------------|-----------|
| 1 | pH 7.00 buffer | Rinse probe in distilled water, submerge in pH 7.00 buffer, adjust offset until reading = 7.00 |
| 2 | pH 4.01 buffer | Rinse, submerge in pH 4.01 buffer, adjust gain/slope until reading = 4.01 |
| 3 | Verify | Re-check pH 7.00; if off by >0.1 pH, repeat |

**Calibration supplies cost**: ~100–240 THB/year (buffer solutions)
**Calibration interval**: Before each batch (every 1–3 days during harvest season)
**Storage**: Always store probe tip submerged in 3M KCl storage solution. Replace storage solution monthly.

---

## Installation in Fermentation Tank

1. **Mounting**: Suspend the probe in the tank such that the glass bulb is fully submerged in the fermenting liquid but the BNC connector and cable stay dry. Use a tank-edge clamp or crossbar mount.
2. **Depth**: Submerge the glass bulb 5–10 cm below the liquid surface. Avoid contact with the tank bottom where sediment accumulates.
3. **Cable routing**: Route the BNC-to-board cable away from tank edges where it can be pinched. Use cable ties with slack for probe removal during cleaning.
4. **Cleaning between batches**: Rinse probe thoroughly with distilled water. If protein or organic buildup is visible, soak in cleaning solution (pepsin/HCl for proteins) for 15 minutes, then rinse.
5. **Waterproofing**: The signal conditioning board must be in a waterproof enclosure (IP65 minimum) outside the tank. Only the probe and its cable enter the liquid.

---

## Alert Thresholds for Coffee Fermentation

| Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-----------|----------------|-------------------|----------------|----------|
| pH (washed) | 4.0–4.8 | 3.5–4.0 or 4.8–5.5 | < 3.5 or > 5.5 | Stop fermentation; wash beans immediately |
| pH (anaerobic) | 3.5–4.5 | 3.0–3.5 or 4.5–5.0 | < 3.0 or > 5.0 | Release pressure; assess batch |
| pH rate of change | −0.1 to −0.3 pH/hr | < −0.05 pH/hr (stalled) | Flat for >4 hours | Check temperature; possible microbial die-off |

---

## Related Topics

- [[Soil-pH-Sensors]] — Soil pH measurement (periodic spot-checks only)
- [[Temperature-Sensors]] — Tank temperature monitoring (paired with pH for fermentation control)
- [[Gas-VOC-Sensors]] — Off-flavor detection during fermentation
- [[Pressure-Sensors]] — CO2 pressure monitoring for anaerobic tanks
- [[Sensor-Calibration-Field-Guide]] — Calibration procedures for all sensors

---

*Last updated: 2026-07-13*
