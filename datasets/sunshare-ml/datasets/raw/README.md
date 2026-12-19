# Raw Dataset Manifest

To keep this deliverable package lightweight and avoid duplicating large raw archives, the original Kaggle datasets are NOT bundled inside this folder.

Place the following exact raw files in `datasets/raw/` (or keep them in the parent folder `../`, which `app/config.py` and `training/*.py` automatically detect) before re-running training:

1. `smart_meter_data.csv` — Model 1 (Anomaly Detection; 30-min normalized intervals, 5,000 rows)
2. `household_power_consumption.txt` or `household_power_consumption.txt.zip` — Model 2 (Consumption Prediction; 1-min kW power, 2,075,259 rows)
3. `Plant_1_Generation_Data.csv` or `Plant_1_Generation_Data.csv.zip` — Model 3 (Solar Generation; Plant 4135001, 15-min intervals, 68,778 rows)
4. `Plant_1_Weather_Sensor_Data.csv` — Model 3 (Solar Weather; Plant 4135001, 15-min intervals, 3,182 rows)
5. `Plant_2_Generation_Data.csv` or `Plant_2_Generation_Data.csv.zip` — Model 3 (Solar Generation; Plant 4136001, 15-min intervals, 67,698 rows)
6. `Plant_2_Weather_Sensor_Data.csv` — Model 3 (Solar Weather; Plant 4136001, 15-min intervals, 3,259 rows)
7. `HomeC.csv` or `HomeC.csv.zip` — Model 4 (Energy-Saving Recommendations reference context; 503,910 valid rows + 1 malformed footer row)

Override the location at any time using the `SUNSHARE_RAW_DATA_DIR` environment variable.
Note: External Kaggle datasets are for model development/prototyping ONLY and are NOT actual SunShare customer records.
