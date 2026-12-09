import unittest

from model import VERSION, predict


class ClassificationTests(unittest.TestCase):
    def test_known_description(self):
        result = predict("banana peel and food leftovers")
        self.assertEqual(result["category"], "Wet Waste")
        self.assertGreater(result["confidence"], 0.5)
        self.assertEqual(result["modelVersion"], VERSION)

    def test_unknown_description(self):
        self.assertIsNone(predict("unrecognizablezz")["category"])


if __name__ == "__main__":
    unittest.main()
