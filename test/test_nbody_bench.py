import re
import unittest
from pathlib import Path

import numpy as np


class BenchmarkStepperTest(unittest.TestCase):
    def test_broadcast_matches_direct_integration(self):
        html = (Path(__file__).resolve().parents[1] / "nbody_bench.html").read_text()
        source = re.search(r'<script type="text/plain" id="py">\n(.*?)</script>', html, re.S)
        self.assertIsNotNone(source)
        namespace = {}
        exec(compile(source.group(1), "nbody_bench.html", "exec"), namespace)

        for dt in (0.0, 0.01, 0.025):
            with self.subTest(dt=dt):
                x, v, m = namespace["make_state"](5)
                step, actual = namespace["bcast_stepper"](x, v, m, dt)
                for _ in range(100):
                    a = np.zeros_like(x)
                    for i in range(x.shape[1]):
                        for j in range(x.shape[1]):
                            if i != j:
                                delta = x[:, j] - x[:, i]
                                a[:, i] += m[j] * delta / np.linalg.norm(delta) ** 3
                    v += a * dt
                    x += v * dt
                    step()
                np.testing.assert_allclose(actual, x, rtol=1e-12, atol=1e-12)


if __name__ == "__main__":
    unittest.main()
