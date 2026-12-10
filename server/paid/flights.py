"""Flight delay and gate alerts (parked). The data provider is not chosen
yet; candidates when this is switched on: AeroDataBox, FlightAware AeroAPI,
or Cirium (all paid per call). Fill in fetch_status for the one picked."""


def fetch_status(flight_number, day):
    """Return {'status', 'gate', 'delay_minutes'} or None if unknown."""
    return None
