import os
import sys

if os.environ.get("CONTRACT_PROBE_TEST_LIMIT") == "stderr":
    os.write(2, b"x" * (1024 * 1024 + 4096))
else:
    os.write(1, b"x" * (8 * 1024 * 1024 + 4096))

schema = int
