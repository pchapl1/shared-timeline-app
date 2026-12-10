"""Photo storage with ONE shared connection.

django-storages makes a new boto3 connection for every thread, and under
Daphne every request runs on a new thread. Each connection costs ~10 MB and
a fraction of a second of CPU, so busy moments (opening the app, saving a
trip) piled them up on the 512 MB server until it froze (Dec 10). boto3
clients are safe to share between threads, so build one and reuse it.
"""

import threading

from storages.backends.s3 import S3Storage


class SharedS3Storage(S3Storage):
    _shared = {}
    _lock = threading.Lock()

    @property
    def connection(self):
        key = (self.bucket_name, self.endpoint_url, self.access_key)
        conn = self._shared.get(key)
        if conn is None:
            with self._lock:
                conn = self._shared.get(key)
                if conn is None:
                    conn = super().connection
                    self._shared[key] = conn
        return conn
