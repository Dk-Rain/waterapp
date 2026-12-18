from django.test import SimpleTestCase

from risk_engine.services import (
    classify_rain,
    classify_snow,
    classify_wind,
    evaluate_checkpoint,
)


class RiskEngineTests(SimpleTestCase):
    def test_wind_thresholds(self):
        self.assertEqual(classify_wind(24.9)[0], "Low")
        self.assertEqual(classify_wind(25.0)[0], "Moderate")
        self.assertEqual(classify_wind(34.9)[0], "Moderate")
        self.assertEqual(classify_wind(35.0)[0], "High")
        self.assertEqual(classify_wind(44.9)[0], "High")
        self.assertEqual(classify_wind(45.0)[0], "Severe")
        self.assertEqual(classify_wind(54.9)[0], "Severe")
        self.assertEqual(classify_wind(55.0)[0], "No Travel")

    def test_rain_thresholds(self):
        self.assertEqual(classify_rain(0.09)[0], "Low")
        self.assertEqual(classify_rain(0.10)[0], "Moderate")
        self.assertEqual(classify_rain(0.24)[0], "Moderate")
        self.assertEqual(classify_rain(0.25)[0], "High")
        self.assertEqual(classify_rain(0.49)[0], "High")
        self.assertEqual(classify_rain(0.50)[0], "Severe")
        self.assertEqual(classify_rain(1.00)[0], "Severe")
        self.assertEqual(classify_rain(1.01)[0], "No Travel")

    def test_snow_thresholds(self):
        self.assertEqual(classify_snow(0.49)[0], "Low")
        self.assertEqual(classify_snow(0.50)[0], "Moderate")
        self.assertEqual(classify_snow(0.99)[0], "Moderate")
        self.assertEqual(classify_snow(1.00)[0], "High")
        self.assertEqual(classify_snow(1.99)[0], "High")
        self.assertEqual(classify_snow(2.00)[0], "Severe")
        self.assertEqual(classify_snow(3.00)[0], "Severe")
        self.assertEqual(classify_snow(3.01)[0], "No Travel")

    def test_load_rules(self):
        # >=55 mph -> No Travel for any load
        res_light = evaluate_checkpoint(
            wind_speed_mph=55.0,
            wind_gusts_mph=55.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            cargo_weight_lb=10000,
        )
        self.assertEqual(res_light.risk_level, "No Travel")

        # 45-54 mph + >30,000 lb -> No Travel (<=30,000 lb remains Severe)
        res_heavy_48 = evaluate_checkpoint(
            wind_speed_mph=40.0,
            wind_gusts_mph=48.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            cargo_weight_lb=35000,
        )
        self.assertEqual(res_heavy_48.risk_level, "No Travel")

        res_under_30k = evaluate_checkpoint(
            wind_speed_mph=40.0,
            wind_gusts_mph=48.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            cargo_weight_lb=28000,
        )
        self.assertEqual(res_under_30k.risk_level, "Severe")

        # 35-44 mph + >40,000 lb -> Severe (<=40,000 lb remains High)
        res_over_40k = evaluate_checkpoint(
            wind_speed_mph=38.0,
            wind_gusts_mph=40.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            cargo_weight_lb=42000,
        )
        self.assertEqual(res_over_40k.risk_level, "Severe")

        res_at_40k = evaluate_checkpoint(
            wind_speed_mph=38.0,
            wind_gusts_mph=40.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            cargo_weight_lb=40000,
        )
        self.assertEqual(res_at_40k.risk_level, "High")
