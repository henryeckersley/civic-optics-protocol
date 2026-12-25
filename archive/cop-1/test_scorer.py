import unittest
from scorer import compute_coi


class CalculatorTests(unittest.TestCase):
    def test_weighted_score(self):
        self.assertAlmostEqual(compute_coi([8, 7, 8, 8, 9]), 7.85)

    def test_extremes(self):
        self.assertEqual(compute_coi([0] * 5), 0)
        self.assertAlmostEqual(compute_coi([10] * 5), 10)

    def test_rejects_missing_values(self):
        with self.assertRaises(ValueError):
            compute_coi([8, 7])

    def test_rejects_out_of_range(self):
        for bad in (-1, 11, float('nan'), float('inf'), float('-inf')):
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    compute_coi([8, 7, 8, bad, 9])

    def test_rejects_untyped_data(self):
        for bad in ('8', None, True):
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    compute_coi([8, 7, 8, bad, 9])


if __name__ == '__main__':
    unittest.main()
