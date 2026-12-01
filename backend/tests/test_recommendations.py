import unittest

from planning.recommendations import recommend_events


class RecommendationTests(unittest.TestCase):
    def test_tag_matches_and_exclusive_conflicts_determine_score(self):
        events = [
            {
                "Title": "Match",
                "Tags": ["indoor", "darmowe"],
                "Coordinates": [54.34, 18.62],
            },
            {
                "Title": "Conflict",
                "Tags": ["outdoor", "platne"],
                "Coordinates": [54.34, 18.62],
            },
        ]

        results = recommend_events(
            events, ["indoor", "darmowe"], 54.34, 18.62
        )

        self.assertEqual(
            [(event["Title"], event["score"]) for event in results],
            [("Match", 2), ("Conflict", -2)],
        )

    def test_distance_breaks_score_ties_and_unknown_locations_come_last(self):
        events = [
            {"Title": "Far", "Tags": ["indoor"], "Coordinates": [54.4, 18.7]},
            {"Title": "Unknown", "Tags": ["indoor"], "Coordinates": None},
            {"Title": "Near", "Tags": ["indoor"], "Coordinates": [54.34, 18.62]},
        ]

        results = recommend_events(events, ["indoor"], 54.34, 18.62)

        self.assertEqual(
            [event["Title"] for event in results],
            ["Near", "Far", "Unknown"],
        )


if __name__ == "__main__":
    unittest.main()
