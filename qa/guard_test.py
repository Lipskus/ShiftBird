"""Positive and negative controls for report screening."""
from pathlib import Path
import tempfile
import unittest
from artifacts import verify

class ReportTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
    def test_allowed(self):
        for name in ['timing.json','test.log','summary.md','report.txt']:
            (self.root/name).write_text("non-sensitive content")
        verify(self.root)
        self.assertEqual(len(list(self.root.iterdir())),4)
    def test_private(self):
        for name,data in [('lie.png',b'not PNG'),('key4.db',b'bytes'),('probe.xpi',b'PK'),
                          ('token.log',b'Authorization: Bearer fake'),('test.txt',b'BEGIN PRIVATE KEY')]:
            with self.subTest(name=name):
                p=self.root/name
                p.write_bytes(data)
                with self.assertRaises(ValueError):verify(self.root)
                self.assertFalse(p.exists())
    def test_encoding(self):
        for enc in ['utf-8','utf-16le','utf-16be']:
            p=self.root/'report.json'
            p.write_bytes("QA_PRIVATE_CANARY".encode(enc))
            with self.assertRaises(ValueError):verify(self.root)
            self.assertFalse(p.exists())
    def test_links(self):
        target=self.root/'public.md'
        target.touch()
        (self.root/'redirect.log').symlink_to(target)
        with self.assertRaises(ValueError):verify(self.root)
        self.assertTrue(target.exists())

if __name__=="__main__":unittest.main()
