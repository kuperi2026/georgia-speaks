import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distanceMeters, validCoordinates, distanceFilterForSpeed } from '../src/lib/geofencing'

test('Haversine is symmetric, zero at an identical point, and robust near the date line',()=>{
 const a={latitude:41.85,longitude:44.72},b={latitude:41.84,longitude:44.71}
 assert.equal(distanceMeters(a,a),0)
 assert.ok(Math.abs(distanceMeters(a,b)-distanceMeters(b,a))<1e-7)
 assert.ok(distanceMeters(a,b)>1300&&distanceMeters(a,b)<1450)
 assert.ok(distanceMeters({latitude:0,longitude:179.999},{latitude:0,longitude:-179.999})<225)
})
test('Invalid and missing positions fail closed',()=>{
 assert.ok(!validCoordinates({latitude:91,longitude:44}))
 assert.ok(!validCoordinates({latitude:41,longitude:Number.NaN}))
 assert.equal(distanceMeters({latitude:91,longitude:44},{latitude:41,longitude:44}),Infinity)
})
test('Distance filter changes by motion bucket',()=>{
 assert.equal(distanceFilterForSpeed(0),8)
 assert.equal(distanceFilterForSpeed(3),18)
 assert.equal(distanceFilterForSpeed(24),35)
 assert.equal(distanceFilterForSpeed(null),25)
})
