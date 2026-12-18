from django.test import SimpleTestCase

from recommendations.services import rank_routes


class RecommendationTests(SimpleTestCase):
    def test_ranking_priority_order(self):
        routes = [
            {
                "id": "Option 1",
                "severe_miles": 10.0,
                "high_risk_miles": 0.0,
                "average_risk": 0.2,
                "duration_minutes": 180.0,
                "no_travel_miles": 0.0,
            },
            {
                "id": "Option 2",
                "severe_miles": 0.0,
                "high_risk_miles": 25.0,
                "average_risk": 0.3,
                "duration_minutes": 190.0,
                "no_travel_miles": 0.0,
            },
            {
                "id": "Option 3",
                "severe_miles": 0.0,
                "high_risk_miles": 5.0,
                "average_risk": 0.4,
                "duration_minutes": 210.0,
                "no_travel_miles": 0.0,
            },
        ]
        ranked = rank_routes(routes)
        self.assertEqual([r["id"] for r in ranked], ["Route A", "Route B", "Route C"])
        # Fewest severe miles (0 vs 10), then fewest high miles (5 vs 25) -> Option 3 wins
        self.assertAlmostEqual(ranked[0]["high_risk_miles"], 5.0)
        self.assertAlmostEqual(ranked[1]["high_risk_miles"], 25.0)
        self.assertAlmostEqual(ranked[2]["severe_miles"], 10.0)
