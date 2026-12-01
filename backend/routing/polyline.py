def decode_polyline(encoded: str, precision: int = 7) -> list[list[float]]:
    """Dekoduje polilinię w formacie Google (MOTIS używa precyzji 7) do [[lat, lon], ...]."""
    factor = 10 ** precision
    points: list[list[float]] = []
    index = lat = lon = 0
    length = len(encoded)

    while index < length:
        deltas = []
        for _ in range(2):
            result = shift = 0
            while True:
                byte = ord(encoded[index]) - 63
                index += 1
                result |= (byte & 0x1F) << shift
                shift += 5
                if byte < 0x20:
                    break
            deltas.append(~(result >> 1) if result & 1 else result >> 1)
        lat += deltas[0]
        lon += deltas[1]
        points.append([round(lat / factor, 6), round(lon / factor, 6)])

    return points
