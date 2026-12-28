import '@angular/compiler';

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/app/core/services/qibla.ts', import.meta.url), 'utf8');

const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    experimentalDecorators: true,
  },
});

// Resolve Angular from the project's installed dependencies.
const angularCoreUrl = import.meta.resolve('@angular/core');

const compiledSource = outputText
  .replaceAll("'@angular/core'", JSON.stringify(angularCoreUrl))
  .replaceAll('"@angular/core"', JSON.stringify(angularCoreUrl));

const { QiblaService } = await import(
  `data:text/javascript;base64,${Buffer.from(compiledSource).toString('base64')}`
);

const service = new QiblaService();

const locations = [
  {
    name: 'Cairo',
    latitude: 30.0444,
    longitude: 31.2357,
    expected: 136.1,
    direction: 'الجنوب الشرقي',
  },
  {
    name: 'London',
    latitude: 51.5074,
    longitude: -0.1278,
    expected: 119.0,
    direction: 'الجنوب الشرقي',
  },
  {
    name: 'New York',
    latitude: 40.7128,
    longitude: -74.006,
    expected: 58.5,
    direction: 'الشمال الشرقي',
  },
  {
    name: 'Jakarta',
    latitude: -6.2088,
    longitude: 106.8456,
    expected: 295.2,
    direction: 'الشمال الغربي',
  },
];

for (const location of locations) {
  test(`Calculates Qibla direction for ${location.name}`, () => {
    const result = service.calculateDirection(location);

    assert.ok(result);

    assert.ok(
      Math.abs(result.bearing - location.expected) < 0.2,
      `Expected ${location.expected}°, received ${result.bearing}°`,
    );

    assert.ok(result.bearing >= 0 && result.bearing < 360);

    assert.equal(result.direction, location.direction);
  });
}

test('Returns null at the Kaaba coordinates', () => {
  assert.equal(
    service.calculateDirection({
      latitude: 21.422487,
      longitude: 39.826206,
    }),
    null,
  );
});

test('Returns null at the antipodal point', () => {
  assert.equal(
    service.calculateDirection({
      latitude: -21.422487,
      longitude: -140.173794,
    }),
    null,
  );
});

const invalidCoordinates = [
  { latitude: 91, longitude: 0 },
  { latitude: -91, longitude: 0 },
  { latitude: 0, longitude: 181 },
  { latitude: 0, longitude: -181 },
  { latitude: NaN, longitude: 0 },
  { latitude: 0, longitude: Infinity },
];

for (const coordinates of invalidCoordinates) {
  test(`Rejects invalid coordinates (${coordinates.latitude}, ${coordinates.longitude})`, () => {
    assert.equal(service.calculateDirection(coordinates), null);
  });
}
