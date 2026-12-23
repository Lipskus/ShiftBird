import unittest
from release_gate import verdict
from readiness import REQUIRED

class ReleaseGateTests(unittest.TestCase):
    def rows(self, status='success'):
        return [(name, status, index) for index, name in enumerate(REQUIRED, 1)]

    def test_all_pass(self):
        self.assertEqual(verdict(self.rows()), 'ready')

    def test_missing_pending_and_running(self):
        for status in ('missing', 'queued', 'in_progress', 'requested', 'waiting', 'pending'):
            with self.subTest(status=status):
                rows = self.rows(); rows[0] = (rows[0][0], status, None)
                self.assertEqual(verdict(rows), 'waiting')

    def test_nonpassing_and_unknown_block(self):
        for status in ('failure', 'cancelled', 'timed_out', 'skipped', 'neutral', 'unknown', None):
            with self.subTest(status=status):
                rows = self.rows(); rows[0] = (rows[0][0], status, 1)
                self.assertEqual(verdict(rows), 'blocked')

    def test_failure_during_other_checks_blocks(self):
        rows = self.rows('in_progress'); rows[0] = (rows[0][0], 'failure', 1)
        self.assertEqual(verdict(rows), 'blocked')

    def test_empty_blocks(self):
        self.assertEqual(verdict([]), 'blocked')

if __name__ == '__main__': unittest.main()
