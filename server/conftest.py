import pytest


@pytest.fixture(autouse=True)
def _no_real_pushes(settings):
    settings.PUSH_DRY_RUN = True
    from notifications import push
    push.OUTBOX.clear()
