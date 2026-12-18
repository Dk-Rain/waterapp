"""Decoder for HERE Routing v8 Flexible Polyline strings."""

from __future__ import annotations

DECODING_TABLE = [
    62, -1, -1, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, -1, -1, -1,
    -1, -1, -1, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, -1, -1,
    -1, -1, 63, -1, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37,
    38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51,
]


def _decode_char(char: str) -> int:
    code = ord(char) - 45
    if code < 0 or code >= len(DECODING_TABLE):
        raise ValueError(f"Invalid flexible polyline character: {char!r}")
    value = DECODING_TABLE[code]
    if value == -1:
        raise ValueError(f"Invalid flexible polyline character: {char!r}")
    return value


def _decode_unsigned_varint(encoded: str, index: int) -> tuple[int, int]:
    result = 0
    shift = 0
    while index < len(encoded):
        value = _decode_char(encoded[index])
        index += 1
        result |= (value & 0x1F) << shift
        if (value & 0x20) == 0:
            return result, index
        shift += 5
    raise ValueError("Unexpected end of flexible polyline")


def _decode_signed_varint(encoded: str, index: int) -> tuple[int, int]:
    value, next_index = _decode_unsigned_varint(encoded, index)
    if value & 1:
        value = -(value >> 1) - 1
    else:
        value = value >> 1
    return value, next_index


def decode_flexpolyline(encoded: str) -> list[list[float]]:
    """Decode a HERE Flexible Polyline into GeoJSON [longitude, latitude] pairs."""
    if not encoded:
        return []

    header_version, index = _decode_unsigned_varint(encoded, 0)
    if header_version != 1:
        raise ValueError(f"Unsupported flexible polyline version: {header_version}")

    header_value, index = _decode_unsigned_varint(encoded, index)
    precision = header_value & 0x0F
    third_dim = (header_value >> 4) & 0x07
    factor = 10**precision

    lat = 0
    lng = 0
    coordinates: list[list[float]] = []

    while index < len(encoded):
        d_lat, index = _decode_signed_varint(encoded, index)
        d_lng, index = _decode_signed_varint(encoded, index)
        lat += d_lat
        lng += d_lng
        if third_dim:
            _, index = _decode_signed_varint(encoded, index)
        coordinates.append([round(lng / factor, 6), round(lat / factor, 6)])

    return coordinates
