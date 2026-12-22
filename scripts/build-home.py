#!/usr/bin/env python3
"""Совместимый запуск общей сборки главной страницы."""
import subprocess
import sys
from pathlib import Path
script = Path(__file__).with_name('build-pages.py')
sys.exit(subprocess.call([sys.executable, str(script), 'home', *sys.argv[1:]]))
