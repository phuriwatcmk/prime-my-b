---
topic: Coffee Processing - Weight Loss Economics & IoT Early Risk Detection
phase: 04-Farmer-Knowledge
status: complete
created: 2026-07-13
updated: 2026-07-13
tags: [coffee-processing, weight-loss, yield, cherry-to-green, wet-process, dry-process, honey-process, iot-sensors, fermentation-monitoring, drying-monitoring, defect-detection, ochratoxin, early-alert]
related: [[Post-Harvest-Processing]], [[IoT-Fermentation-Control]], [[Coffee-Economics]], [[Sensor-Metrics-Thresholds]]
---

# Coffee Processing: Weight Loss Economics & IoT Early Risk Detection

> **Summary**: From cherry to exportable green bean, coffee undergoes a dramatic 80-85% weight reduction. This knowledge base dissects every processing stage to distinguish **"good loss"** (expected process weight reduction that produces no waste) from **"bad loss"** (true waste and defects), quantifies the probability of cost loss per method, and maps each stage to specific IoT sensor risks that can be detected early to prevent catastrophic quality dips.

---

## Table of Contents

1. [Overview: Why This Matters](#1-overview-why-this-matters)
2. [Coffee Cherry Anatomy & Composition](#2-coffee-cherry-anatomy--composition)
3. [Processing Methods: Step-by-Step After Cherry Harvest](#3-processing-methods-step-by-step-after-cherry-harvest)
   - 3.1 [Washed (Wet) Process](#31-washed-wet-process)
   - 3.2 [Natural (Dry) Process](#32-natural-dry-process)
   - 3.3 [Honey (Pulped Natural) Process](#33-honey-pulped-natural-process)
   - 3.4 [Specialty Methods: Anaerobic & Yeast Inoculation](#34-specialty-methods-anaerobic--yeast-inoculation)
4. [Weight Loss Per Stage: Good Loss vs Bad Loss](#4-weight-loss-per-stage-good-loss-vs-bad-loss)
   - 4.1 [Cherry Composition Breakdown](#41-cherry-composition-breakdown)
   - 4.2 [Washed Process Weight Loss Table](#42-washed-process-weight-loss-table)
   - 4.3 [Natural Process Weight Loss Table](#43-natural-process-weight-loss-table)
   - 4.4 [Honey Process Weight Loss Table](#44-honey-process-weight-loss-table)
   - 4.5 [Comparative Summary: Which Method Loses Most?](#45-comparative-summary-which-method-loses-most)
5. [Defining "Good Loss" vs "Bad Loss" (Waste)](#5-defining-good-loss-vs-bad-loss-waste)
6. [Risk per Processing Stage & IoT Early Detection](#6-risk-per-processing-stage--iot-early-detection)
   - 6.1 [Sorting / Floating Stage Risks](#61-sorting--floating-stage-risks)
   - 6.2 [Depulping Stage Risks](#62-depulping-stage-risks)
   - 6.3 [Fermentation Stage Risks](#63-fermentation-stage-risks)
   - 6.4 [Washing Stage Risks](#64-washing-stage-risks)
   - 6.5 [Drying Stage Risks](#65-drying-stage-risks)
   - 6.6 [Stabilization / Resting Stage Risks](#66-stabilization--resting-stage-risks)
   - 6.7 [Hulling / Milling Stage Risks](#67-hulling--milling-stage-risks)
   - 6.8 [Storage Stage Risks](#68-storage-stage-risks)
7. [IoT Sensor Architecture for Coffee Processing](#7-iot-sensor-architecture-for-coffee-processing)
   - 7.1 [Sensor Types & Specifications](#71-sensor-types--specifications)
   - 7.2 [Alert Thresholds & Response Protocols](#72-alert-thresholds--response-protocols)
8. [Financial Impact: Quantifying Loss Prevention with IoT](#8-financial-impact-quantifying-loss-prevention-with-iot)
9. [Key Research Sources](#9-key-research-sources)

---

## 1. Overview: Why This Matters

Understanding the weight loss trajectory from fresh cherry to exportable green bean is not merely an academic exercise -- it is the foundation of farm profitability calculations, processing method selection, and quality control investment decisions. A farmer who harvests 1,000 kg of fresh cherries does not get 1,000 kg of sellable product; depending on the processing method chosen, they will yield between 150-200 kg of green coffee beans. The remaining 800-850 kg is either **expected process reduction** (removing fruit layers and water) or **true waste/defects** (moldy beans, over-fermented lots, insect damage).

The distinction between these two categories is critical:

- **Good Loss (Process Weight Reduction)**: The removal of pulp, mucilage, parchment, and water that is inherent to converting a fruit into a seed. This loss is predictable, consistent, and does not represent a failure. The byproducts (pulp, mucilage, parchment) can often be repurposed as compost, animal feed, or biofuel.

- **Bad Loss (True Waste / Defects)**: Weight lost to preventable quality failures such as over-fermentation, mold growth, insect infestation, physical damage during depulping, or improper drying. This is the loss IoT sensors aim to minimize.

For a Northern Thailand Arabica farmer selling at specialty premiums (150-400% above commodity), even a 2-3% reduction in defect-related loss can mean the difference between profit and loss for an entire harvest season.

---

## 2. Coffee Cherry Anatomy & Composition

Before understanding weight loss, we must understand what makes up a coffee cherry. A fresh, ripe coffee cherry has the following layered structure:

| Layer | Also Called | % of Fresh Cherry Weight (approx.) | % of Dry Matter | Description |
|-------|-------------|--------------------------------------|------------------|-------------|
| Exocarp | Outer Skin | 5-8% | ~9% | Thin, colorful outer skin (red when ripe). Rich in anthocyanins and polyphenols. |
| Mesocarp | Pulp / Flesh | 30-45% | ~21-32% | Sugary, fleshy layer. Contains fructose, glucose, and pectin. The primary material removed during depulping. |
| Mucilage | Mesocarp inner layer | 5-15% | ~5-14% | Gelatinous, sticky layer surrounding the parchment. Rich in sugars that drive fermentation. |
| Endocarp | Parchment / Hull | 10-12% | ~10-12% | Woody, papery shell protecting the bean. Removed during hulling/milling. |
| Silver Skin | Chaff | ~1% | ~1% | Thin membrane adhering to the green bean. Removed during roasting as chaff. |
| Seed (Bean) | Green Bean | ~15-20% of fresh weight | ~55% of dry matter | The actual coffee seed. Contains ~45-55% of the cherry's total dry matter. |

**Moisture Content**: A freshly harvested coffee cherry has approximately 55-65% moisture content by weight (TechnoServe Wet Mill Processing Guide; World Bank FAU14). The target moisture content for exportable green coffee is 10-12%. This means a significant portion of the weight loss across all processes is simply water evaporation.

**Key Insight**: On a dry matter basis, the bean itself represents approximately 55% of the cherry's total mass. However, because fresh cherries are ~60% water, the bean is only 15-20% of the fresh weight. This is why 100 kg of fresh cherries yield only 15-20 kg of green beans after complete processing and drying.

---

## 3. Processing Methods: Step-by-Step After Cherry Harvest

### 3.1 Washed (Wet) Process

The washed process produces the cleanest, most consistent cup profile and is the dominant method for specialty Arabica worldwide. It removes all fruit material before drying.

**Step 1: Sorting & Floating (Reception)**
- Fresh cherries are sorted by hand or mechanically to remove leaves, twigs, and underripe/overripe cherries.
- Cherries are floated in water: ripe cherries sink, while floaters (underripe, dried, insect-damaged) are removed.
- Typical removal: 5-15% of received cherry weight as floaters and foreign matter.

**Step 2: Depulping**
- Cherries pass through a depulper machine that squeezes the outer skin and most of the pulp off the bean.
- The pulp (exocarp + mesocarp) is separated and becomes a byproduct.
- Remaining: parchment coffee with mucilage still attached (~40-45% of original cherry weight).

**Step 3: Fermentation**
- The depulped beans (still in parchment with mucilage) are placed in fermentation tanks for 12-72 hours.
- Natural enzymes and bacteria break down the mucilage, changing the pH from ~5.5-6.0 down to ~3.5-4.5.
- Temperature range: typically 15-25C for washed process; if ambient exceeds 28C, fermentation accelerates and risks over-fermentation.
- The mucilage is broken down and loosened from the parchment surface.

**Step 4: Washing**
- Fermented beans are washed with clean water to remove the degraded mucilage.
- The resulting wash water contains dissolved sugars, organic acids, and microorganisms.
- The friction from washing or mechanical demucilagers removes the remaining mucilage.
- Remaining: clean wet parchment coffee (~38-42% of original cherry weight, ~50-55% moisture).

**Step 5: Drying**
- Wet parchment coffee is dried on raised beds, patios, or in mechanical dryers.
- Target moisture content: 10-12% (from ~55% starting moisture).
- Duration: 7-21 days on raised beds; 24-48 hours in mechanical dryers.
- Remaining: dry parchment coffee (~18-20% of original cherry weight).

**Step 6: Stabilization (Resting)**
- Dry parchment coffee rests for 30-60 days (or longer) in parchment form.
- Moisture equalizes throughout the bean; flavor stabilizes.
- Remaining: still ~18-20% of original cherry weight (minimal loss during resting if stored properly).

**Step 7: Hulling (Milling)**
- The parchment layer is removed mechanically, revealing the green bean.
- Parchment accounts for approximately 18-20% of dry parchment weight.
- Remaining: green coffee beans (~14-16% of original cherry weight, or 80% of parchment weight).

**Step 8: Sorting & Grading**
- Green beans are sorted by size (screen size), density, color, and defect count.
- Defective beans (black, sour, insect-damaged) are removed.
- Electronic color sorters or manual hand-sorting removes 1-5% defects.
- Final exportable green coffee: ~12-18% of original cherry weight.

**Typical Overall Yield**: 100 kg fresh cherry -> 15-18 kg exportable green bean (World Bank: 16.5% average for Arabica; ResearchGate study: 15.9% wet, 16.2% dry).

### 3.2 Natural (Dry) Process

The oldest processing method, where the entire cherry is dried intact before removal of dried fruit layers. Common in Brazil, Ethiopia, and regions with limited water access.

**Step 1: Sorting & Floating**
- Same as washed process: removal of foreign matter and floaters (5-15% loss).

**Step 2: Whole-Cherry Drying**
- Entire cherries (skin, pulp, mucilage, parchment, and bean) are laid out to dry.
- Initial moisture: ~60%; target: 10-12%.
- Duration: 15-30 days on raised beds (turned frequently to prevent mold).
- The fruit dries into a dark, raisin-like shell around the bean.
- Remaining: dry cherry / dried pods (~18-22% of original fresh weight).

**Step 3: Resting / Stabilization**
- Dried cherries rest for 30-90 days in their dried hull.
- Allows moisture equalization and flavor development.

**Step 4: Hulling / Milling**
- The entire dried fruit (skin + dried pulp + mucilage + parchment) is removed in one pass through a dry mill.
- This removes significantly more material than wet-process hulling (which only removes parchment).
- Remaining: green coffee beans (~14-18% of original cherry weight).

**Step 5: Sorting & Grading**
- Same as washed: remove defective beans (1-5% loss).
- Final: ~12-18% exportable green coffee.

**Typical Overall Yield**: 100 kg fresh cherry -> 16-18 kg exportable green bean (slightly higher than washed because some pulp sugars migrate into the bean during drying, adding minor weight).

### 3.3 Honey (Pulped Natural) Process

A hybrid method that removes the skin but leaves varying amounts of mucilage on during drying, creating sweetness in the cup.

**Step 1: Sorting & Floating** (same as above)

**Step 2: Depulping** (same as washed)

**Step 3: Mucilage Management (NO Fermentation Tank)**
- Unlike washed process, beans are NOT placed in fermentation tanks.
- Instead, they go directly to drying with the mucilage still attached.
- Three sub-levels based on how much mucilage is left:
  - **White Honey**: 20-30% mucilage remaining (nearly all removed mechanically)
  - **Yellow Honey**: 40-60% mucilage remaining
  - **Red Honey**: 60-80% mucilage remaining
  - **Black Honey**: 80-100% mucilage remaining (almost all retained)

**Step 4: Drying with Mucilage**
- The mucilage-draped parchment is dried on raised beds.
- The sugars in the mucilage caramelize and permeate into the bean during drying.
- **Critical risk**: High-mucilage lots (red/black honey) dry very slowly and are extremely prone to mold and over-fermentation on the drying bed itself.
- Duration: 10-25 days (longer than washed due to mucilage layer).
- Remaining: dry parchment coffee (~18-22% of original weight).

**Step 5-8**: Resting, hulling, sorting (same as washed process).

**Typical Overall Yield**: 100 kg fresh cherry -> 15-17 kg exportable green bean.

### 3.4 Specialty Methods: Anaerobic & Yeast Inoculation

**Anaerobic Fermentation**: Cherries (whole or depulped) are sealed in airtight containers for 48-120+ hours. The lack of oxygen changes microbial activity, producing unique flavor compounds (tropical fruit, wine-like notes). CO2 buildup is monitored -- if pressure exceeds safe levels, valves release gas. pH typically drops faster (to 3.0-3.8), and temperature can spike to 30-35C, requiring active monitoring.

**Yeast Inoculation**: Specific commercial yeast strains (e.g., Lalvin QA23, Torulaspora delbrueckii) are added to the fermentation tank to drive predictable flavor profiles. Temperature control is more critical (18-25C optimal) because the yeast's metabolic activity is temperature-dependent. These methods have been central to the 2016 Thai processing revolution that elevated Catimor to specialty grade.

---

## 4. Weight Loss Per Stage: Good Loss vs Bad Loss

### 4.1 Cherry Composition Breakdown (Starting Point: 100 kg Fresh Cherry)

| Component | % of Fresh Weight | Weight (kg) | Classification |
|-----------|-------------------|-------------|----------------|
| Water Content | 55-65% | 55-65 kg | Good Loss (evaporates) |
| Pulp (Skin + Flesh) | 30-40% | 30-40 kg | Good Loss (removable byproduct) |
| Mucilage | 5-15% | 5-15 kg | Good Loss (fermented/washed away) |
| Parchment | 10-12% of dry weight | ~4-5 kg | Good Loss (removed at milling) |
| Green Bean (target) | 15-20% | 15-20 kg | **Product** |

> **Pulp Byproduct Value**: Coffee pulp -- the exocarp and mesocarp removed during depulping -- is far more than a processing discard. It is a rich source of **antioxidants** (polyphenols, anthocyanins), **dietary fiber**, pectin, and fermentable sugars. These compounds make it a valuable co-product with multiple commercial applications: as a **food ingredient** (functional flours, cascara tea, natural colorants), **animal feed** (ensiled pulp for cattle, up to 20% of ruminant diets), or **organic fertilizer and compost**. In regions with established coffee processing infrastructure, pulp-derived products can generate secondary revenue streams that offset 5-15% of processing costs.

### 4.2 Washed Process Weight Loss Table

Starting with **100 kg of fresh ripe cherries**:

| Stage | Output Weight (kg) | Cumulative Loss (%) | Loss Type | Classification |
|-------|--------------------|---------------------|-----------|----------------|
| Fresh Cherry (input) | 100.0 | 0% | -- | -- |
| After Sorting/Float | 88-95 | 5-12% | Floaters, debris | Good Loss (quality control) |
| After Depulping | 40-45 | 55-60% | Pulp removed | Good Loss (byproduct) |
| After Fermentation | 38-43 | 57-62% | Mucilage broken down | Good Loss (process) |
| After Washing | 38-42 | 58-62% | Mucilage washed away | Good Loss (byproduct) |
| After Drying (to 10-12% MC) | 18-20 | 80-82% | Water evaporation + remaining fruit | Good Loss (moisture) |
| After Stabilization | 18-20 | 80-82% | Minimal | Good Loss (negligible) |
| After Hulling | 14.5-16.5 | 83.5-85.5% | Parchment removed | Good Loss (byproduct) |
| After Sorting/Grading | 14-16 | 84-86% | Defects removed | **Bad Loss (1-2%)** |
| **Final Exportable Green Bean** | **14-16** | **84-86%** | -- | **Yield = 14-16%** |

### 4.3 Natural Process Weight Loss Table

Starting with **100 kg of fresh ripe cherries**:

| Stage | Output Weight (kg) | Cumulative Loss (%) | Loss Type | Classification |
|-------|--------------------|---------------------|-----------|----------------|
| Fresh Cherry (input) | 100.0 | 0% | -- | -- |
| After Sorting/Float | 88-95 | 5-12% | Floaters, debris | Good Loss (quality control) |
| After Whole-Cherry Drying | 18-22 | 78-82% | Water + partial fruit drying | Good Loss (moisture) |
| After Resting | 18-22 | 78-82% | Minimal | Good Loss (negligible) |
| After Hulling (removes all dried fruit) | 14-16 | 84-86% | Skin + dried pulp + mucilage + parchment | Good Loss (byproduct) |
| After Sorting/Grading | 13-16 | 84-87% | Defects, insect damage, mold | **Bad Loss (2-5%)** |
| **Final Exportable Green Bean** | **13-16** | **84-87%** | -- | **Yield = 13-16%** |

**Note**: Natural process typically has higher defect-related loss (2-5% vs 1-2% for washed) because the entire fruit is present during drying, making it more susceptible to mold, uneven drying, and insect damage.

### 4.4 Honey Process Weight Loss Table

Starting with **100 kg of fresh ripe cherries**:

| Stage | Output Weight (kg) | Cumulative Loss (%) | Loss Type | Classification |
|-------|--------------------|---------------------|-----------|----------------|
| Fresh Cherry (input) | 100.0 | 0% | -- | -- |
| After Sorting/Float | 88-95 | 5-12% | Floaters, debris | Good Loss (quality control) |
| After Depulping | 40-45 | 55-60% | Pulp removed | Good Loss (byproduct) |
| After Drying with Mucilage | 18-22 | 78-82% | Water + mucilage sugars dry | Good Loss (moisture) |
| After Stabilization | 18-22 | 78-82% | Minimal | Good Loss (negligible) |
| After Hulling | 14.5-16.5 | 83.5-85.5% | Parchment + dried mucilage residue | Good Loss (byproduct) |
| After Sorting/Grading | 13.5-16 | 84-86.5% | Defects, mold, over-ferment | **Bad Loss (1.5-3.5%)** |
| **Final Exportable Green Bean** | **13.5-16** | **84-86.5%** | -- | **Yield = 13.5-16%** |

### 4.5 Comparative Summary: Which Method Loses Most?

| Metric | Washed | Natural | Honey |
|--------|--------|---------|-------|
| **Total Weight Loss** | 84-86% | 84-87% | 84-86.5% |
| **Expected "Good Loss"** | 83-85% | 82-85% | 82.5-85% |
| **Preventable "Bad Loss" (Defects)** | 1-2% | 2-5% | 1.5-3.5% |
| **Cherry-to-Green Ratio** | 5.5:1 to 7:1 | 5.5:1 to 7.5:1 | 6:1 to 7.5:1 |
| **Byproduct Volume** | High (pulp + mucilage + parchment + wash water) | Medium (dried husk) | Medium-High (pulp + dried mucilage + parchment) |
| **Water Usage** | Very High (40-60L per kg cherry) | Low | Low-Medium |
| **Mold/Fermentation Risk** | Medium (controlled tanks) | High (on drying bed) | High (on drying bed with sugars) |
| **Defect Risk Level** | Lowest | Highest | Medium-High |

**Key Takeaway**: The total weight loss is remarkably consistent (84-87%) across all methods because the fundamental composition of the cherry does not change. What changes is the **defect risk** -- how much of the 15-20% of green bean you actually get to sell vs. having to throw away. Natural process has the highest bad loss (2-5%), washed has the lowest (1-2%), and honey sits in between. This is where IoT sensors deliver the most value: reducing the bad loss percentage.

> **Pre-Roasting Context**: The weight loss journey does not end with green beans. During roasting, green coffee typically loses another **14-20%** of its weight, primarily through moisture evaporation and the release of CO2 and volatile compounds. Lighter roasts lose less (**11-13%**), while darker roasts lose more (**17-18%**). This means that from 100 kg of fresh cherry, the roaster ultimately receives only **~11-14 kg** of roasted coffee -- a total loss of **86-89%** from harvest to cup.

---

## 5. Defining "Good Loss" vs "Bad Loss" (Waste)

### Good Loss: Expected Process Weight Reduction

Good loss is the predictable, inherent weight reduction that occurs as part of transforming a fruit into a storable seed. It is NOT waste -- it is the cost of producing the desired product.

| Good Loss Category | What Happens | % of Cherry | Is It Waste? |
|-------------------|--------------|-------------|--------------|
| **Water Evaporation** | Moisture drops from ~60% to ~11% during drying | 40-50% | NO -- required for shelf stability |
| **Pulp Removal** | Exocarp + mesocarp mechanically separated at depulper | 30-40% | NO -- rich co-product (antioxidants, dietary fiber, pectin); used for food ingredients, animal feed, or fertilizer |
| **Mucilage Removal** | Sugar layer broken down by fermentation or washed away | 5-15% | NO -- dissolved sugars become wash water (treatable) |
| **Parchment Removal** | Woody hull removed at dry mill | 3-5% | NO -- byproduct (fuel, mulch, animal bedding) |
| **Silver Skin** | Thin membrane lost during roasting | ~1% | NO -- becomes chaff (can be used as garden mulch) |
| **Floater Rejection** | Underripe/dried/defective cherries float and are removed | 5-12% | PARTIALLY -- most are low-quality, but 1-3% may contain salvageable beans |

### Bad Loss: True Waste & Defects

Bad loss is weight lost to preventable quality failures. This is the waste that IoT sensors can help reduce.

| Bad Loss Category | What Happens | Typical % of Cherry | Detectable by IoT? |
|------------------|--------------|---------------------|-------------------|
| **Over-Fermentation** | Beans left too long in fermentation tank; pH drops below 3.5; sour, vinegar off-flavors develop | 0.5-2% | YES -- pH sensor, temperature sensor |
| **Mold Growth (Drying)** | Insufficient airflow or rain during drying causes fungal growth; Aspergillus ochraceus produces Ochratoxin A (OTA) | 1-3% | YES -- humidity sensor, temperature sensor |
| **Uneven Drying** | Beans dried too fast (case-hardening) or too slow; internal moisture pockets cause later mold | 0.5-1.5% | YES -- moisture sensor, temperature sensor |
| **Insect Damage** | Coffee berry borer or storage weevils; beans with holes are graded out | 0.5-2% | PARTIALLY -- temperature/humidity monitoring reduces risk |
| **Physical Damage** | Cracked or chipped beans from aggressive depulper settings | 0.3-1% | PARTIALLY -- vibration/acoustic sensors on depulper |
| **Cherry Souring** | Delayed processing (>12 hours after harvest) causes premature fermentation in the fruit | 1-3% | YES -- temperature sensor on harvested cherry |
| **Discoloration / Foxing** | Improper storage (high humidity, temperature fluctuation) causes bean discoloration | 0.5-1% | YES -- humidity/temperature sensor in storage |
| **OTA Contamination** | Ochratoxin A from Aspergillus mold; if detected above EU limits (5 ppb roasted), entire lot rejected | 1-100% | YES -- humidity/temperature control prevents mold; lab testing confirms |

**Total Bad Loss Range**: 1-5% of cherry weight (5-30% of the green bean yield value).

**Financial Impact**: If a farmer produces 1,000 kg of exportable green beans at $4.00/kg (specialty), a 2% defect loss = 20 kg x $4.00 = $80 lost. At scale (10,000 kg), this becomes $800. For premium lots at $10-20/kg, the loss is proportionally larger.

---

## 6. Risk per Processing Stage & IoT Early Detection

This section maps every processing stage to its specific risks and the IoT sensors that can detect problems early, before they become irreversible defects.

### 6.1 Sorting / Floating Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| High floater ratio | Poor harvest selectivity, drought stress, pest damage | Visual inspection + weight logging | Floaters > 15% of total | Improve picking training; target only red ripe cherries |
| Delayed processing | Cherries sit >12 hours before sorting | Temperature sensor (on cherry pile) | Pile temperature > 30C within 6 hours of harvest | Process within 6-8 hours of harvest; use shade and ventilation |

### 6.2 Depulping Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| Pulp remaining on bean | Worn depulper plates, wrong gap setting | Visual check + output weight logging | Parchment output > 48% of cherry input | Regular depulper maintenance and calibration |
| Bean cracking/chipping | Too tight depulper gap, overly dry cherries | Acoustic/vibration sensor on depulper output | Abnormal vibration frequency; cracked bean rate > 2% | Adjust depulper gap; ensure cherries are processed within 24h |
| Incomplete depulping | Immature cherries, machine jamming | Weight ratio monitoring (pulp weight vs expected) | Pulp weight deviation > 10% from expected | Remove green/underripe cherries at sorting stage |

### 6.3 Fermentation Stage Risks

This is the **highest-impact stage** for IoT monitoring. More quality defects originate here than any other single stage.

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| **Over-fermentation** | Fermentation time too long; high temperature accelerates microbial activity | pH sensor (submerged in tank); temperature sensor | pH < 3.5 OR temperature > 28C (washed) / > 35C (anaerobic) | Stop fermentation when pH reaches target (3.8-4.2 for washed); use shade or cold water to control temperature |
| **Under-fermentation** | Time too short; low temperature slows microbial activity | pH sensor; temperature sensor | pH > 4.5 after expected fermentation period | Extend fermentation time; relocate to warmer area |
| **Stuck Fermentation** | Microbial die-off due to temperature shock or chemical contamination | pH sensor (flat-line readings); temperature sensor | pH stops decreasing for >4 hours mid-fermentation | Monitor temperature stability; avoid contaminating tanks |
| **Anaerobic Pressure Buildup** | CO2 accumulation in sealed tanks exceeds safe pressure | Pressure sensor (on anaerobic tank) | Tank pressure > 1.5 bar | Install pressure relief valves; monitor CO2 output |
| **Off-flavor Development** | Unwanted bacteria (Enterobacter, etc.) dominate fermentation | pH sensor + temperature + gas sensor (MQ-135 for VOCs) | Abnormal VOC levels; pH drop pattern inconsistent with normal fermentation | Use clean tanks; consider yeast inoculation for predictable fermentation |
| **Fungal Contamination** | Mold growth on tank walls or bean surface | Humidity sensor (air above tank); visual camera | Humidity > 85% RH at tank surface for >12 hours | Clean tanks between batches; ensure ventilation |

### 6.4 Washing Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| Incomplete mucilage removal | Insufficient washing friction or water flow | Tactile check; visual inspection of bean surface | Mucilage residue detected on >5% of beans | Extend wash time; use mechanical demucilager |
| Water contamination | Recycled water with high organic load | Water pH sensor; turbidity sensor | Wash water pH < 5.0 or turbidity > 50 NTU | Use clean, fresh water; change wash water between batches |
| Bean damage during washing | Aggressive mechanical washing | Vibration/acoustic sensor on washing channel | Abnormal vibration patterns | Adjust water flow and channel slope |

### 6.5 Drying Stage Risks

Drying is the **second most critical stage** for IoT monitoring. More coffee is ruined during drying than any other post-fermentation stage.

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| **Mold Growth** | High humidity (>70% RH), rain, condensation, insufficient airflow | Humidity sensor (DHT22); temperature sensor | RH > 70% for >6 hours during drying period; bean temperature > 35C with RH > 65% | Cover beds during rain; increase bed depth management; use fans for airflow |
| **Case Hardening** | Drying too fast (hot sun, high temp) causes bean exterior to harden while interior stays wet | Temperature sensor (on bean surface); moisture sensor (pin-type in bean sample) | Bean surface temperature > 40C; drying rate > 2% moisture per hour | Shade during peak sun hours (11am-2pm); turn beans more frequently; reduce bed depth to 3-5 cm |
| **Over-Drying** | Beans dried below 9% moisture; beans become brittle and lose flavor volatiles | Moisture sensor (in-bean or sample-based) | Moisture content < 9% | Remove from drying beds when target moisture (10-12%) is reached; store immediately |
| **Under-Drying** | Beans remain above 12.5% moisture; prone to mold during storage | Moisture sensor | Moisture content > 12.5% after expected drying period | Extend drying time; improve airflow; use mechanical dryer for final stage |
| **Re-wetting** | Rain or dew after beans have partially dried; causes cracking and mold | Humidity sensor + rain sensor | Sudden RH spike > 85% or rain detected during drying | Install retractable roof/covers; use weather forecast alerts |
| **Uneven Drying** | Thick layers, poor turning frequency, mixed bean sizes | Multi-point temperature sensors across bed | Temperature differential > 5C between top and bottom of bed | Reduce bed depth to 3-5 cm; turn beans minimum 3x/day; screen beans for uniform size before drying |

### 6.6 Stabilization / Resting Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| Moisture migration | Beans stored in non-climate-controlled warehouse; RH fluctuations | Warehouse humidity sensor; bean moisture sensor (periodic) | Warehouse RH > 65% or < 40%; bean moisture drift > 2% from target | Store in hermetic bags (GrainPro); climate-controlled warehouse |
| Flavor degradation | High temperature storage accelerates staling | Temperature sensor (warehouse) | Warehouse temperature > 25C | Cool, well-ventilated storage; avoid direct sunlight on storage area |
| Pest infestation | Coffee weevils, moths in storage | Temperature/humidity sensor; pheromone traps | Conditions favorable for pests (RH > 60%, T > 25C) for extended periods | Hermetic storage; temperature and humidity control; regular inspection |

### 6.7 Hulling / Milling Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| Bean breakage | Huller gap too tight; beans too dry (moisture < 9%) | Vibration sensor on huller; moisture sensor on input | Vibration spike > threshold; input moisture < 9.5% | Adjust huller gap; condition beans to 10-12% before hulling |
| Incomplete hulling | Huller gap too loose; parchment still attached | Optical/color sensor on output line; weight comparison | Parchment residue detected on >3% of beans | Calibrate huller gap; run beans through huller twice if needed |

### 6.8 Storage Stage Risks

| Risk | Cause | Early Detection Sensor | Alert Trigger | Prevention |
|------|-------|----------------------|---------------|------------|
| **Ochratoxin A (OTA) Development** | Aspergillus ochraceus mold growth in stored beans due to high humidity/temperature | Humidity + temperature sensor; periodic lab testing | Warehouse RH > 65% AND T > 25C for >72 hours | Maintain RH 40-60%, T < 25C; hermetic bags; regular OTA testing |
| Condensation damage | Temperature cycling causes condensation inside bags | Temperature sensor (ambient + bean mass); humidity sensor | Temperature differential > 10C within 24 hours | Avoid temperature cycling; use insulated storage |
| Oxidation / flavor loss | Exposure to oxygen over time | Oxygen sensor (in hermetic storage); time tracking | O2 levels > 5% in sealed bag (indicates seal failure) | Vacuum seal or nitrogen flush; verify bag integrity |

---

## 7. IoT Sensor Architecture for Coffee Processing

### 7.1 Sensor Types & Specifications

Based on current research and deployed systems (Rwanda IoT coffee monitoring, USK ESP32 fermentation monitor, Circuit Digest drying monitor), the following sensor stack covers all critical risk detection points:

| Sensor | Model | Measures | Accuracy | Typical Cost (USD) | Placement | Detects Risks |
|--------|-------|----------|----------|-------------------|-----------|---------------|
| **Temperature & Humidity** | DHT22 | Ambient temp + RH | +/- 0.5C, +/- 2% RH | $3-5 | Fermentation tank, drying bed, warehouse | Over-fermentation, mold, case hardening, OTA risk |
| **pH Sensor** | 4502C / analog pH probe | Liquid pH | +/- 0.1 pH | $10-25 | Fermentation tank (submerged) | Over/under-fermentation, stuck fermentation |
| **Moisture Sensor** | Pin-type resistive / capacitive | Bean moisture content | +/- 1-2% MC | $5-15 | Drying bed (in-bean sample), storage | Over/under-drying, re-wetting |
| **Gas / VOC Sensor** | MQ-135 | Air quality (NH3, benzene, alcohol, smoke) | Qualitative | $3-5 | Fermentation tank headspace, drying area | Off-flavor development, spoilage gases |
| **Pressure Sensor** | BMP280 / MPX5010 | Atmospheric / tank pressure | +/- 1 hPa | $2-5 | Anaerobic fermentation tank | Dangerous CO2 pressure buildup |
| **Rain / Weather Sensor** | Capacitive rain sensor | Rainfall detection | Binary (rain/no rain) | $3-8 | Drying area (outdoor) | Re-wetting risk during sun-drying |
| **Temperature Probe (In-Bean)** | DS18B20 (waterproof) | Bean core temperature | +/- 0.5C | $2-3 | Inserted into bean sample on drying bed | Case hardening (surface vs core differential) |
| **Light Sensor** | LDR / BH1750 | Light intensity (lux) | Varies | $1-3 | Drying area | Sun exposure management |
| **Camera / Vision** | ESP32-CAM | Visual monitoring | N/A | $10-15 | Fermentation tank, drying bed | Surface mold, color changes, foaming |
| **Acoustic / Vibration** | SW-420 / piezo | Machine vibration | Binary / analog | $2-5 | Depulper, huller | Machine malfunction, bean damage |

**Microcontroller**: ESP32 ($3-8) is the dominant platform for coffee IoT due to built-in WiFi/BLE, low cost, and sufficient GPIO pins. It supports simultaneous multi-sensor reading and cloud connectivity.

**Communication**: WiFi (local network), LoRaWAN (for remote farms), or NB-IoT (cellular). For Northern Thailand hillside farms, LoRaWAN is often preferred due to limited WiFi/ cellular coverage.

**Power**: Solar panel + LiPo battery for outdoor drying beds; USB power for fermentation tank and indoor stations.

### 7.2 Alert Thresholds & Response Protocols

| Stage | Parameter | Green (Normal) | Yellow (Warning) | Red (Critical) | Response |
|-------|-----------|----------------|-------------------|----------------|----------|
| **Cherry Reception** | Time since harvest | < 6 hours | 6-12 hours | > 12 hours | Priority processing; check pile temperature |
| **Cherry Reception** | Pile temperature | < 28C | 28-32C | > 32C | Spread cherries; increase ventilation; process immediately |
| **Fermentation** | pH (washed) | 4.0-4.8 | 3.5-4.0 or 4.8-5.5 | < 3.5 or > 5.5 | Stop fermentation; wash beans |
| **Fermentation** | Temperature | 18-25C | 25-28C or 15-18C | > 28C or < 15C | Cool/heat tank; extend/shorten fermentation |
| **Fermentation** | Duration | 12-48 hours | 48-72 hours | > 72 hours | Wash immediately; assess for over-ferment |
| **Drying** | Bean moisture | 10-12% | 12-14% or 9-10% | > 14% or < 9% | Adjust drying time/conditions |
| **Drying** | Ambient RH | < 65% | 65-75% | > 75% | Cover beds; increase airflow; move to shelter |
| **Drying** | Bean temperature | < 35C | 35-40C | > 40C | Add shade; reduce bed depth; increase turning |
| **Drying** | Rain detected | No | Light rain | Heavy/rain > 30 min | Cover beds immediately |
| **Storage** | Warehouse RH | 40-60% | 60-65% or 35-40% | > 65% or < 35% | Activate dehumidifier/humidifier; check bag seals |
| **Storage** | Warehouse temp | < 25C | 25-30C | > 30C | Improve ventilation; move beans to cooler area |
| **Anaerobic** | Tank pressure | < 1.0 bar | 1.0-1.5 bar | > 1.5 bar | Release pressure via relief valve |

---

## 8. Financial Impact: Quantifying Loss Prevention with IoT

### Scenario: Northern Thailand Arabica Farm (5 Rai / ~0.8 hectares)

**Assumptions**:
- Harvest: 2,000 kg fresh cherry per season
- Processing method: Washed
- Green bean yield without IoT: 16% = 320 kg
- Green bean yield with IoT: 16.8% (0.8% reduction in defects) = 336 kg
- Specialty price: $4.50/kg green bean (FOB)

| Metric | Without IoT | With IoT | Improvement |
|--------|-------------|----------|-------------|
| Fresh cherry input | 2,000 kg | 2,000 kg | -- |
| Green bean yield | 320 kg (16%) | 336 kg (16.8%) | +16 kg |
| Revenue | $1,440 | $1,512 | +$72 |
| IoT sensor kit cost (1x) | -- | ~$50-100 | -- |
| IoT annual connectivity | -- | ~$20-40 | -- |
| **Net benefit (Year 1)** | -- | **$12-52** | **+1-4% margin** |
| **Net benefit (Year 2+)** | -- | **$32-52** | **+2-4% margin** |

### Scenario: Premium Micro-Lot (Anaerobic Fermentation)

For high-value anaerobic lots where OTA contamination or over-fermentation can destroy an entire batch:

| Metric | Without IoT | With IoT |
|--------|-------------|----------|
| Batch size (green bean) | 50 kg | 50 kg |
| Defect rate (no monitoring) | 8% | 1% (with pH/temp monitoring) |
| Lost beans | 4 kg | 0.5 kg |
| Premium price | $15/kg | $15/kg |
| **Revenue loss from defects** | **$60** | **$7.50** |
| **Saved per batch** | -- | **$52.50** |

At this price point, a single prevented over-fermentation incident pays for the entire fermentation monitoring sensor kit.

### ROI Summary

| Farm Scale | Cherry (kg/yr) | IoT Investment | Defect Reduction | Annual Savings | ROI (Year 1) |
|------------|----------------|----------------|------------------|----------------|--------------|
| Small (2-5 rai) | 1,000-3,000 | $80-150 | 0.5-1% | $15-60 | 10-50% |
| Medium (10-20 rai) | 5,000-12,000 | $200-400 | 0.8-1.5% | $150-600 | 50-200% |
| Large (50+ rai) | 25,000+ | $500-1,000 | 1-2% | $800-3,000+ | 100-300%+ |

**Note**: The above calculations only account for direct defect reduction. Indirect benefits include improved cup consistency (higher SCA scores), better buyer relationships, premium lot qualification, and reduced labor costs from automated monitoring. These indirect benefits often exceed the direct savings by 2-5x.

---

## 9. Key Research Sources

| Source | Key Data Point | URL |
|--------|---------------|-----|
| World Bank FAU14 | 1 kg Arabica cherry yields 16.5% clean green bean; parchment MC 55-60% | documents1.worldbank.org/curated/en/311271467993475518/pdf/FAU14.pdf |
| ResearchGate - Conversion Ratio Study | Wet processing: 15.9% yield; Dry processing: 16.2% yield | researchgate.net/figure/Conversion-ratio-of-red-cherry-to-clean-coffee |
| TechnoServe Wet Mill Processing Guide | Fresh cherry MC ~65%; green bean export target 10-12% MC | technoserve.org/wp-content/uploads/2022/03/TechnoServe-Wet-Mill-Processing-Guide.pdf |
| ScienceDirect - Coffee Processing Waste | >90% of cherry biomass becomes processing byproduct (pulp, mucilage, parchment) | sciencedirect.com/science/article/pii/S1364032124009894 |
| Feedipedia | Dry matter composition: beans ~55%, parchment 10-12%, mucilage 5-14%, skin ~9% | feedipedia.org/node/549 |
| Barista Mtaani | 1.25 kg parchment = 1 kg green bean (80% yield after hulling) | baristamtaani.co.ke/coffee-calculations-at-kenya-coffee-school |
| Green Coffee Collective | Washed cherry-to-green ratio: 5:1 to 6:1 | greencoffeecollective.com/pages/glossary/cherry-to-green-ratio |
| Food Research (Rwanda) | Cherry MC 55-65% wb; parchment with mucilage 55.6% MC | myfoodresearch.com/uploads/8/4/8/5/84855864/_31__fr-2022-498_bizimungu.pdf |
| USK IoT Fermentation Monitor | DHT22 (+/- 0.5C, +/- 2% RH); pH sensor for real-time monitoring | publications.usk.ac.id/index.php/jre/article/view/757 |
| ResearchGate - IoT Coffee Quality Rwanda | Monitors pH, moisture, temperature, humidity via microcontroller + cloud alerts | researchgate.net/publication/318695151 |
| Hackster.io - Fermentation Monitoring | nRF54L15 DK with pH, DHT22, gas sensors for post-harvest monitoring | hackster.io/ahmadradhy/fermentation-monitoring-in-post-harvest-coffee-processing-0acf10 |
| Circuit Digest - IoT Coffee Drying | Arduino-based drying monitoring with temp/humidity control | circuitdigest.com/microcontroller-projects/drying-monitoring-for-coffee-based-on-iot |
| MDPI - OTA Reduction in Coffee | OTA from Aspergillus; controlled drying/humidity prevents contamination | mdpi.com/2309-608X/10/8/590 |
| MOKOSmart - IoT Coffee Supply Chain | 7 IoT use cases across coffee supply chain including quality monitoring | mokosmart.com/iot-in-the-coffee-supply-chain |
| SciELO - IoT Coffee Drying Technology | Portable sensor set for grain temp, air temp, RH, and moisture during drying | scielo.org.co/scielo.php?script=sci_arttext&pid=S0121-11292024000300002 |

---

*Last updated: 2026-07-13 | Research compiled from peer-reviewed papers, industry guides, and IoT deployment reports.*