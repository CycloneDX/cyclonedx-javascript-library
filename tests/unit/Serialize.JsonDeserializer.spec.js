/*!
This file is part of CycloneDX JavaScript Library.

Licensed under the Apache License, Version 2.0 (the "License")
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

   http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

SPDX-License-Identifier: Apache-2.0
Copyright (c) OWASP Foundation. All Rights Reserved.
*/

const assert = require("node:assert/strict")

const { suite, test } = require("mocha")

const { Serialize, Spec, Enums, Models } = require("../../")

const { createComplexStructure } = require("../_data/models")

const {
  JsonDeserializer,
  JsonSerializer,
  JSON: {
    Normalize: { Factory },
  },
} = Serialize

const manipulateBomRef = (bom, newRef = "-") => {
  const parsed = JSON.parse(bom)
  parsed.components[0] = { ...parsed.components[0], additionalProperty: null }
  parsed.components[0]["bom-ref"] = newRef
  return JSON.stringify(parsed)
}

suite("unit: Serialize.JsonDeserializer", () => {
  const normalizerFactory = new Factory(Spec.Spec1dot6)
  const jsonSerializer = new JsonSerializer(normalizerFactory)
  const denormalizer = new JsonDeserializer()
  const minimal = { bomFormat: "CycloneDX", specVersion: "1.6" }
  const minimalJSON = JSON.stringify(minimal)

  test("handles minimal BOM round trip", () => {
    const denormalized = denormalizer.deserialize(minimalJSON)
    const normalized = jsonSerializer.serialize(denormalized)
    const roundTrippedDenormalized = denormalizer.deserialize(normalized)
    const roundTrippedNormalized = jsonSerializer.serialize(
      roundTrippedDenormalized,
    )
    assert.deepEqual(denormalized, roundTrippedDenormalized)
    assert.equal(normalized, roundTrippedNormalized)
    const actual = JSON.parse(normalized)
    assert.deepEqual(actual, { ...actual, ...minimal })
  })

  test("handles BOM version and serialNumber", () => {
    const withVersionAndSerial = {
      ...minimal,
      version: 1,
      serialNumber: "urn:uuid:123e4567-e89b-12d3-a456-426614174000",
    }
    const denormalized = denormalizer.deserialize(
      JSON.stringify(withVersionAndSerial),
    )
    const normalized = jsonSerializer.serialize(denormalized)
    const roundTrippedDenormalized = denormalizer.deserialize(normalized)
    const roundTrippedNormalized = jsonSerializer.serialize(
      roundTrippedDenormalized,
    )
    assert.deepEqual(denormalized, roundTrippedDenormalized)
    assert.equal(normalized, roundTrippedNormalized)
    const actual = JSON.parse(normalized)
    assert.deepEqual(actual, { ...actual, ...withVersionAndSerial })
  })

  test("handles complex structure round trip with strictRefs", () => {
    const bom = createComplexStructure()
    // bom.metadata = new Models.Metadata()
    // bom.services = new Models.ServiceRepository()
    // bom.vulnerabilities = new Models.Vulnerability.VulnerabilityRepository()

    const normalized = jsonSerializer.serialize(bom, {})
    const roundTripped = jsonSerializer.serialize(
      denormalizer.deserialize(normalized, { strictRefs: true }),
      {},
    )
    // Fails due to dependencies atm
    assert.equal(roundTripped, normalized)
  })

  test("fails with dangling refs and strictRefs enabled", () => {
    const bom = createComplexStructure()
    const normalized = jsonSerializer.serialize(bom, {})
    const parsed = manipulateBomRef(normalized)

    assert.throws(() => {
      denormalizer.deserialize(parsed, { strictRefs: true })
    }, /unresolved reference/)
  })

  test("with dangling refs and strictRefs disabled", () => {
    const bom = createComplexStructure()
    const normalized = jsonSerializer.serialize(bom, {})
    const parsed = manipulateBomRef(normalized)

    denormalizer.deserialize(parsed, {
      strictRefs: false,
    })
  })

  test("rejects unknown properties", () => {
    const bom = createComplexStructure()
    const normalized = jsonSerializer.serialize(bom, {})

    assert.throws(() => {
      denormalizer.deserialize(manipulateBomRef(normalized), {
        strictRefs: true,
        strictProps: true,
      })
    }, /unsupported property/)
  })
})
