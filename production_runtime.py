"""Production entrypoint; HTTP workers never start the table clock."""
import os
from pathlib import Path
import time
from app import app
from release_info import PUBLIC_VERSION
from blackjack_store import ACCOUNT_CURRENCY
from workshop_buttons import register_workshop_buttons

app.config.update(
    DEBUG=False, TESTING=False, LOCAL_DEVELOPMENT=False, OFFLINE_VERSION='',
    PUBLIC_RELEASE=PUBLIC_VERSION, DEPLOYMENT_ID=f'{PUBLIC_VERSION}-server.1', BUTTON_RUNTIME_ENABLED=True,
    BLACKJACK_FIXED_STAKE=500, BLACKJACK_CURRENCY=ACCOUNT_CURRENCY,
    BLACKJACK_DEALER_PEEK=False,
    # The historical flag also gates the approved public computer seats.
    CONQUEST_OFFLINE_BOTS=True,
)
register_workshop_buttons(app)
public_url=app.config['PUBLIC_URL'].rstrip('/')
stream_url=public_url.replace('https://','wss://',1).replace('http://','ws://',1)+'/traders-stream'
app.config.update(
    TRADERS_SECRET_FILE=str(Path(__file__).parent/'runtime/traders/gateway.secret'),
    TRADERS_SERVICE_URL='http://127.0.0.1:8792',
    TRADERS_WEBSOCKET_URL=stream_url,
)

app.config.update(
    FUGGER_SECRET_FILE=str(Path(__file__).parent/'runtime/fugger/gateway.secret'),
    FUGGER_SERVICE_URL='http://127.0.0.1:8797',
    FUGGER_WEBSOCKET_URL=public_url.replace('https://','wss://',1).replace('http://','ws://',1)+'/fugger-stream',
)


def clock():
    import fcntl
    from blackjack_clock import tick_clock
    lock = open(Path(app.config['DATABASE']).parent / 'blackjack-clock.lock', 'a')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit('Another Blackjack clock already owns this database.')
    while True:
        try:
            tick_clock(app)
        except Exception:
            app.logger.exception('Blackjack clock tick failed')
            time.sleep(5)
        time.sleep(.5)

if __name__ == '__main__':
    clock()
