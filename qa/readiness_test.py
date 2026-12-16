import unittest
from readiness import REQUIRED,assess,report

class Review(unittest.TestCase):
    def setUp(self):
        self.runs=[dict(path=".github/workflows/"+path,head_repository={"full_name":"a/b"},
                 head_branch="main",head_sha="abc",id=i+1,event="push",status="completed",conclusion="success")
                 for i,path in enumerate(REQUIRED.values())]
    def check(self):
        rows=assess(self.runs,"abc","a/b")
        return report(rows,"sample","123","abc","a/b")
    def test_complete(self):
        text,ok=self.check()
        self.assertTrue(ok)
        self.assertIn("Manual review required",text)
    def test_missing(self):
        self.runs.pop()
        self.assertFalse(self.check()[1])
    def test_incomplete(self):
        for state in ["failure","skipped","cancelled","timed_out",None]:
            self.runs[0].update(conclusion=state)
            self.assertFalse(self.check()[1])
    def test_latest(self):
        self.runs.append(dict(self.runs[0],id=99,conclusion="failure"))
        self.assertFalse(self.check()[1])
    def test_wrong_source(self):
        for kw in [dict(head_sha="other"),dict(event="pull_request"),dict(head_repository=None),dict(head_branch="dev")]:
            with self.subTest(**kw):
                previous=self.runs[0]
                self.runs[0]=dict(previous,**kw)
                self.assertFalse(self.check()[1])
                self.runs[0]=previous
if __name__=="__main__":unittest.main()
