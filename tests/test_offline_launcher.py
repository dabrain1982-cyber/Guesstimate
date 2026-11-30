import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

CONTROLLER=Path(r'D:\Guesstimate\deploy\run_offline_version.py')
spec=importlib.util.spec_from_file_location('shared_offline_launcher',CONTROLLER)
launcher=importlib.util.module_from_spec(spec);spec.loader.exec_module(launcher)

class OfflineLauncherTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        self.previous=launcher.ROOT;launcher.ROOT=self.root
        (self.root/'releases').mkdir()
        (self.root/'releases/offline-current.json').write_text(json.dumps({'version':'1.2','port':8784}))
        (self.root/'releases/1.2.json').write_text(json.dumps({'workspace':'offline-versions/1.2','port':8784}))
        self.workspace=self.root/'offline-versions/1.2'
        (self.workspace/'deploy').mkdir(parents=True)
        (self.workspace/'deploy/run_local.py').write_text('pass\n')
    def tearDown(self):launcher.ROOT=self.previous;self.temp.cleanup()
    def test_uses_the_existing_workspace(self):
        version,workspace,port,_=launcher.selected_workspace()
        self.assertEqual((version,workspace,port),('1.2',self.workspace,8784))
    def test_does_not_prepare_other_versions(self):
        with self.assertRaises(RuntimeError):launcher.selected_workspace('1.3')
        self.assertFalse((self.root/'offline-versions/1.3').exists())
    def test_refuses_workspace_outside_offline_versions(self):
        (self.root/'releases/1.2.json').write_text(json.dumps({'workspace':'../elsewhere','port':8784}))
        with self.assertRaises(RuntimeError):launcher.selected_workspace()
    def test_only_runtime_code_requires_reload(self):
        first=launcher.source_signature(self.workspace)
        (self.workspace/'templates').mkdir();(self.workspace/'templates/home.html').write_text('new tile')
        self.assertEqual(first,launcher.source_signature(self.workspace))
        (self.workspace/'app.py').write_text('new python route\n')
        self.assertNotEqual(first,launcher.source_signature(self.workspace))
    def test_wrong_server_identity_is_not_reused(self):
        status={'version':'1.2','workspace':str(self.workspace)}
        self.assertTrue(launcher.same_workspace(status,'1.2',self.workspace))
        self.assertFalse(launcher.same_workspace(status,'1.1',self.workspace))
        self.assertFalse(launcher.same_workspace(status,'1.2',self.root/'other'))

if __name__=='__main__':unittest.main()
