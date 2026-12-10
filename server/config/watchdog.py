"""Restart the server if it stops answering. See config/asgi.py."""

import faulthandler
import os
import sys
import threading
import time
import urllib.request

PORT = int(os.environ.get('PORT', '8080'))
HOST = os.environ.get('WATCHDOG_HOST', 'timelines-server.fly.dev')


def healthy():
    req = urllib.request.Request(
        f'http://127.0.0.1:{PORT}/health/',
        headers={'Host': HOST, 'X-Forwarded-Proto': 'https'},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status == 200
    except Exception:
        return False


def run(interval=15, misses_allowed=3, warmup=40):
    time.sleep(warmup)
    misses = 0
    last = time.monotonic()
    while True:
        time.sleep(interval)
        now = time.monotonic()
        # A long gap means the machine was suspended; start counting again.
        if now - last > interval * 4:
            misses = 0
        last = now
        if healthy():
            misses = 0
            continue
        misses += 1
        print(f'WATCHDOG health check missed ({misses}/{misses_allowed})', flush=True)
        if misses >= misses_allowed:
            print('WATCHDOG server is stuck; thread dump follows, then restarting', flush=True)
            faulthandler.dump_traceback(file=sys.stdout, all_threads=True)
            sys.stdout.flush()
            os._exit(1)


def start():
    threading.Thread(target=run, name='watchdog', daemon=True).start()
