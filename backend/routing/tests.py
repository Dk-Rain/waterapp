from django.test import SimpleTestCase

from routing.checkpoints import generate_checkpoints
from routing.polyline import decode_flexpolyline


class RoutingTests(SimpleTestCase):
    def test_decode_flexpolyline(self):
        # Known HERE flexible polyline vector: precision=5, [(50.10228, 8.69821), (50.10201, 8.69567)]
        # Encoded string from HERE flexpolyline specification.
        coords = decode_flexpolyline("BFoz5xJ67i1B1B7PzIhaxL7Y")
        self.assertGreaterEqual(len(coords), 2)
        lng0, lat0 = coords[0]
        self.assertAlmostEqual(lat0, 50.10228, places=4)
        self.assertAlmostEqual(lng0, 8.69821, places=4)

    def test_checkpoint_generator_intervals(self):
        # Straight line roughly ~138 miles across Illinois/Indiana latitude ~41.8N
        polyline = [[-87.6298, 41.8781], [-85.0, 41.8781]]
        cps_25 = generate_checkpoints(polyline, interval_miles=25)
        cps_10 = generate_checkpoints(polyline, interval_miles=10)
        cps_50 = generate_checkpoints(polyline, interval_miles=50)

        self.assertGreater(len(cps_10), len(cps_25))
        self.assertGreater(len(cps_25), len(cps_50))
        self.assertEqual(cps_25[0].mile_marker, 0.0)
        self.assertAlmostEqual(sum(cp.segment_miles for cp in cps_25), cps_25[-1].mile_marker, places=1)
