#!/usr/bin/env python3
"""Совместимый запуск общей сборки страницы компании."""
import subprocess
import sys
from pathlib import Path
script = Path(__file__).with_name('build-pages.py')
sys.exit(subprocess.call([sys.executable, str(script), 'about', *sys.argv[1:]]))
