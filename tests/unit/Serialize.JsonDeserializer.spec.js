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

const specs = [
  Spec.Spec1dot2,
  Spec.Spec1dot3,
  Spec.Spec1dot4,
  Spec.Spec1dot5,
  Spec.Spec1dot6,
  Spec.Spec1dot7,
]

suite("unit: Serialize.JsonDeserializer", () => {

  suite("negative tests", () => {
    const minimal = {
      bomFormat: "CycloneDX",
      specVersion: '1.6',
    }
    const denormalizer = new JsonDeserializer()

    for (const [name, input, pattern] of [
      ['null bom', null, /\$: expected an object/],
      ['array bom', [], /\$: expected an object/],
      ['not CycloneDX', { ...minimal, bomFormat: 'other' }, /bomFormat/],
      ['missing version', { bomFormat: 'CycloneDX' }, /specVersion/],
      ['unsupported version', { ...minimal, specVersion: '0.3' }, /specVersion/],
      ['XML-only version', { ...minimal, specVersion: '1.1' }, /specVersion/],
      ['invalid BOM version', { ...minimal, version: 0 }, /version/],
      ['invalid type', { ...minimal, components: {} }, /components/],
      ['invalid date', { ...minimal, metadata: { timestamp: 'invalid' } }, /timestamp/],
      ['null type', { ...minimal, metadata: null }, /metadata/],
      ['unsupported field', { ...minimal, compositions: [] }, /compositions.*unsupported property/],
      ['nested unsupported field', { ...minimal, components: [{ type: 'library', name: 'a', modified: false }] }, /components\[0\].modified/],
      ['missing required field', { ...minimal, components: [{ type: 'library' }] }, /components\[0\].name/],
      ['invalid enum value', { ...minimal, components: [{ type: 'bogus', name: 'a' }] }, /components\[0\].type/],
      ['merging props of NamedLicense and SPDXLicense', { ...minimal, metadata: { licenses: [{ license: { id: 'MIT', name: 'MIT' } }] } }, /name/],
      ['duplicate bom-ref', { ...minimal, components: [{ type: 'library', name: 'a', 'bom-ref': 'x' }], services: [{ name: 'b', 'bom-ref': 'x' }] }, /duplicate reference/],
      ['empty bom-ref', { ...minimal, services: [{ name: 'b', 'bom-ref': '' }] }, /empty or duplicate reference/],
      ['unknown dep owner', { ...minimal, dependencies: [{ ref: 'missing' }] }, /dependencies\[0\].ref.*unresolved/],
      ['unknown dep target', { ...minimal, services: [{ name: 'a', 'bom-ref': 'a' }], dependencies: [{ ref: 'a', dependsOn: ['missing'] }] }, /dependsOn\[0\].*unresolved/],
      ['duplicate hash algorithm', { ...minimal, components: [{ type: 'library', name: 'a', hashes: [{ alg: 'MD5', content: 'a' }, { alg: 'MD5', content: 'b' }] }] }, /duplicate hash algorithm/]
    ]) {
      test(`rejects ${name}`, () => {
        assert.throws(() => denormalizer.deserialize(JSON.stringify(input), { strictRefs: true, strictProps: true }), pattern)
      })
    }
  })

  for (const specVersion of specs) {
    const denormalizer = new JsonDeserializer()
    const minimal = {
      bomFormat: "CycloneDX",
      specVersion: specVersion.version,
    }
    const minimalJSON = JSON.stringify(minimal)
    const normalizerFactory = new Factory(specVersion)
    const jsonSerializer = new JsonSerializer(normalizerFactory)

    suite(`spec version ${specVersion.version}`, () => {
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

      test('restores nested models, forward and cyclic references with shared identity', () => {
        const bom = denormalizer.deserialize(JSON.stringify({
          ...minimal,
          metadata: {
            component: { type: 'application', name: 'root', 'bom-ref': 'root' }
          },
          components: [{
            type: 'library',
            name: 'parent',
            'bom-ref': 'parent',
            components: [{ type: 'library', name: 'child', 'bom-ref': 'child' }],
            licenses: [
              { license: { id: 'MIT' } },
              { license: { name: 'custom', text: { content: 'license text' } } },
              { expression: 'MIT OR Apache-2.0' }
            ]
          }],
          services: [{ name: 'service', 'bom-ref': 'service' }],
          dependencies: [
            { ref: 'child', dependsOn: ['service'] },
            { ref: 'root', dependsOn: ['parent'] },
            { ref: 'service', dependsOn: ['child'] }
          ],
          vulnerabilities: [{
            affects: [
              { ref: 'child', versions: [{ version: '1', status: 'affected' }, { range: 'vers:npm/<2' }] },
              { ref: 'urn:cdx:ac35b126-ef3a-11ed-a05b-0242ac120003/1#external' }
            ]
          }]
        }))
        const [parent] = bom.components
        const [child] = parent.components
        const [service] = bom.services
        const [vulnerability] = bom.vulnerabilities
        const [affect, external] = vulnerability.affects
        assert.equal([...bom.metadata.component.dependencies][0], parent.bomRef)
        assert.equal([...child.dependencies][0], service.bomRef)
        assert.equal([...service.dependencies][0], child.bomRef)
        assert.equal(affect.ref.value, child.bomRef.value)
        assert.ok(external.ref instanceof Models.BomLinkElement)
        assert.ok([...affect.versions][0] instanceof Models.Vulnerability.AffectedSingleVersion)
        assert.ok([...affect.versions][1] instanceof Models.Vulnerability.AffectedVersionRange)
        const [spdx, named, expression] = parent.licenses
        assert.ok(spdx instanceof Models.SpdxLicense)
        assert.ok(named instanceof Models.NamedLicense)
        assert.ok(named.text instanceof Models.Attachment)
        assert.ok(expression instanceof Models.LicenseExpression)
      })

      test('preserves false, zero and empty values', () => {
          const bom = denormalizer.deserialize(JSON.stringify({
            ...minimal,
            version: 1,
            components: [{
              type: 'library',
              name: 'a',
              version: '',
              swid: { tagId: 'tag', name: 'a', patch: false, tagVersion: 0 },
              properties: [{ name: 'empty', value: '' }]
            }],
            vulnerabilities: [{ ratings: [{ score: -2 }] }]
          }))
          const [component] = bom.components
          const [vulnerability] = bom.vulnerabilities
          assert.equal(bom.version, 1)
          assert.equal(component.version, '')
          assert.equal(component.swid.patch, false)
          assert.equal(component.swid.tagVersion, 0)
          assert.equal([...component.properties][0].value, '')
          assert.equal([...vulnerability.ratings][0].score, -2)
        })

        test('rejects malformed JSON', () => {
          assert.throws(() => deserializer.deserialize('{'), ReferenceError)
        })

    })
  }
})