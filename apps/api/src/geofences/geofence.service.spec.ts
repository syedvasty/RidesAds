import { describe, expect, it } from 'vitest';
import { assertGeoJson } from './geofence.service';
describe('geofence validation', () => {
  it('accepts polygons', () => expect(() => assertGeoJson({ type: 'Polygon', coordinates: [[[-87,41],[-86,41],[-86,42],[-87,41]]] })).not.toThrow());
  it('rejects unsupported geometry collections', () => expect(() => assertGeoJson({ type: 'GeometryCollection', coordinates: [] })).toThrow(/GeoJSON/));
});
