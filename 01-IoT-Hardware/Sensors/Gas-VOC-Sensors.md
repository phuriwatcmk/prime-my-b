---
topic: Gas & VOC Sensors for Coffee Fermentation
phase: 1
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [iot, sensor, gas, VOC, coffee-processing, fermentation, off-flavor, thailand, hardware]
related: [Liquid-pH-Sensors, Temperature-Sensors, Pressure-Sensors]
---

# Gas & VOC Sensors for Coffee Fermentation

> **Summary**: During coffee fermentation, microbial activity produces volatile organic compounds (VOCs) including alcohols, esters, and organic acids. When unwanted bacteria dominate — particularly Enterobacter and other spoilage organisms — the VOC profile shifts toward undesirable compounds (ammonia, sulfur compounds, acetic acid). Gas/VOC sensors provide an early-warning signal for off-flavor development before pH alone indicates a problem.

---

## Overview

Coffee fermentation is a microbially driven process. Beneficial microorganisms (lactic acid bacteria, specific yeast strains) produce desirable flavor precursors, while spoilage organisms produce off-flavors described as "stinker," "onion," "vinegar," or "medicinal." Gas sensors cannot identify specific microorganisms, but they can detect the **bulk shift in volatile compound concentration** that accompanies a microbial imbalance.

Gas/VOC sensors are a **secondary** monitoring channel — pH remains the primary fermentation metric. However, gas sensors can detect problems earlier than pH in some scenarios:
- Enterobacter contamination can produce off-flavor VOCs before pH drops significantly.
- Stuck fermentations (flat pH) may still produce spoilage VOCs from non-acid-producing bacteria.
- Anaerobic tanks can accumulate CO2 and ethanol vapors that indicate fermentation rate even without pH access.

---

## Sensor Comparison

| Model | Measures | Sensitivity | Interface | Price (THB) | Best For |
|-------|----------|-------------|-----------|-------------|----------|
| **MQ-135** | NH3, benzene, alcohol, smoke, CO2 | Broad (qualitative) | Analog | 105–175 | ⭐ General fermentation VOC monitoring |
| **MQ-3** | Alcohol, ethanol | Specific to ethanol | Analog | 105–175 | Ethanol-specific fermentation tracking |
| **MQ-4** | Methane, natural gas | Methane specific | Analog | 105–175 | Biogas detection (not primary for coffee) |
| **CCS811** | eCO2, TVOC | Digital (ppb-level TVOC) | I2C | 350–700 | Research-grade VOC quantification |
| **SGP30** | eCO2, TVOC | Digital (ppb-level TVOC) | I2C | 700–1,400 | Premium multi-gas, auto-baseline |

---

## Recommended Sensors

### MQ-135 — Best Value for Fermentation Tank Monitoring

| Attribute | Detail |
|-----------|--------|
| **Model** | MQ-135 gas sensor module |
| **Target Gases** | Ammonia (NH3), benzene, alcohol, smoke, CO2 |
| **Detection Range** | 10–1,000 ppm (NH3); 10–10,000 ppm (alcohol) |
| **Output** | Analog voltage (0–5V) proportional to gas concentration |
| **Interface** | Analog pin on ESP32 (ADC); also has digital threshold output (comparator) |
| **Price in THB** | **105–175 THB** |
| **Where to Buy** | Shopee Thailand, Lazada, AliExpress |

The MQ-135 is a metal-oxide semiconductor (MOS) gas sensor. When target gases contact the sensor's heated tin dioxide (SnO2) surface, the electrical conductivity changes proportionally to gas concentration. The sensor includes a built-in heater element that must reach operating temperature (requires ~150 mA during warm-up, ~50 mA during operation).

**For coffee fermentation**, the MQ-135's broad sensitivity is both a strength (catches multiple spoilage indicators) and a weakness (cannot distinguish which specific gas is elevated). It is best used as a **trend monitor**: establish a baseline VOC level during normal fermentation, then trigger alerts when readings deviate significantly from the baseline pattern.

**Important limitations**:
- **Warm-up time**: The sensor requires a 24–48 hour burn-in period before first use, and a 2–5 minute warm-up on each power-on before readings stabilize.
- **Qualitative only**: The analog output indicates relative gas concentration, not absolute ppm. For quantitative readings, calibrate against a known gas concentration.
- **Cross-sensitivity**: The sensor responds to multiple gases simultaneously. Cannot distinguish NH3 from alcohol from benzene.
- **Humidity sensitivity**: MOS sensors are affected by humidity. Co-locate with a DHT22 or SHT31 for humidity compensation.
- **Sensor drift**: The SnO2 surface degrades over time. Replace sensor module every 12–18 months in continuous-use deployments.

### CCS811 — Research-Grade Digital VOC Sensor

| Attribute | Detail |
|-----------|--------|
| **Model** | CCS811 (AMS) |
| **Measures** | Equivalent CO2 (eCO2) + Total Volatile Organic Compounds (TVOC) |
| **TVOC Range** | 0–1,187 ppb |
| **Accuracy** | ±15% (after 48-hour burn-in) |
| **Interface** | I2C |
| **Price in THB** | **350–700 THB** (breakout board) |
| **Where to Buy** | Shopee Thailand, AliExpress |

The CCS811 provides digital TVOC readings in ppb, making it far more quantitative than the MQ-135. It includes an internal baseline algorithm. For anaerobic fermentation research or premium micro-lot monitoring where VOC data is logged for cup-quality correlation, the CCS811 is the better choice. However, it costs 2–3× more than an MQ-135.

---

## Installation in Fermentation Tank

1. **Mounting position**: Mount the sensor **in the headspace** of the fermentation tank — the air gap above the liquid. Do NOT submerge the sensor in the fermenting liquid.
2. **Enclosure**: The sensor must be in a waterproof enclosure with a small vent hole or gas-permeable membrane (Gore-Tex patch) to allow VOCs to reach the sensor while keeping liquid out.
3. **Distance from liquid**: Position 5–10 cm above the liquid surface to avoid splashing.
4. **Condensation management**: Fermentation tanks produce warm, humid air. Include a desiccant pack in the enclosure and position the vent hole downward to prevent condensation ingress.
5. **Anaerobic tank**: For sealed anaerobic tanks, mount the sensor inside the tank before sealing. Use a cable gland to route wires through the tank wall. Ensure the sensor and enclosure can withstand the CO2 pressure environment.

---

## Alert Thresholds for Coffee Fermentation

| Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-----------|----------------|-------------------|----------------|----------|
| MQ-135 analog reading (trend) | Within 20% of baseline | 20–50% above baseline | > 50% above baseline | Check pH; assess for off-flavor; consider early wash |
| MQ-135 analog reading (absolute) | < 2.5V (typical clean ferment) | 2.5–3.5V | > 3.5V sustained | High probability of spoilage organisms |
| CCS811 TVOC | < 200 ppb | 200–500 ppb | > 500 ppb | VOC spike; cross-check with pH trend |

> **Note**: MQ-135 voltage thresholds are highly installation-specific. They MUST be calibrated against your tank's baseline during a known-clean fermentation before setting alert thresholds. The values above are starting guidelines only.

---

## Related Topics

- [[Liquid-pH-Sensors]] — Primary fermentation monitoring metric
- [[Temperature-Sensors]] — Tank temperature monitoring
- [[Pressure-Sensors]] — CO2 pressure for anaerobic tanks
- [[Sensor-Calibration-Field-Guide]] — Calibration procedures

---

*Last updated: 2026-07-13*
