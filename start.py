"""Launch the public frontend and its private, single-worker market API."""
import os
import signal
import subprocess
import sys
import time

api_port = 8011 if os.getenv("PORT") == "8010" else 8010
env = dict(os.environ, HOSTNAME="0.0.0.0", PORT=os.getenv("PORT","10000"),
           MARKET_API_ORIGIN=f"http://127.0.0.1:{api_port}")
children = []
def stop(*_):
    raise SystemExit(0)
signal.signal(signal.SIGTERM, stop)
signal.signal(signal.SIGINT, stop)
try:
    children.append(subprocess.Popen([sys.executable, "-m", "uvicorn", "market_service.main:app",
                                      "--host", "127.0.0.1", "--port", str(api_port), "--workers", "1"]))
    children.append(subprocess.Popen(["node", "server.js"], env=env))
    while all(p.poll() is None for p in children):
        time.sleep(0.5)
    sys.exit(1)
finally:
    for p in children:
        if p.poll() is None: p.terminate()
    for p in children:
        try: p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()
