/*!
This file is part of CycloneDX JavaScript Library.

Licensed under the Apache License, Version 2.0 (the "License");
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

const { Serialize, Spec, Enums } = require("../../")

const {
  JsonDeserializer,
  JsonSerializer,
  JSON: {
    Normalize: { Factory },
  },
} = Serialize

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
      serialNumber: "urn:uuid:123e4567-e89b-12d3-a456-426614174000"
    }
    const denormalized = denormalizer.deserialize(JSON.stringify(withVersionAndSerial))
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

  test("handles nested BOM components", () => {
    const withComponents = {
      ...minimal,
      components: [
        {
          type: Enums.ComponentType.Container,
          name: "example-component",
          'bom-ref': "bom-ref",
          author: "author",
          authors: [
            {
              name: "author-name",
              email: "author@example.com",
              phone: "123-456-7890"
            }
          ],
          copyright: "copyright",
          description: "description",
          group: "group",
          publisher: "publisher",
          purl: "purl",
          scope: Enums.ComponentScope.Required,
          version: "1.0.0",
          cpe: "cpe:2.3:a:microsoft:internet_explorer:8.0.6001:beta:*:*:*:*:*:*",
          properties: [
            {
              name: "p-name",
              value: "p-value"
            }
          ],
          components: [
            {
              type: Enums.ComponentType.Library,
              name: "nested-component",
              'bom-ref': "nested-bom-ref",
              version: "3.2.1",
              components: [
                {
                  type: Enums.ComponentType.Library,
                  name: "nested-nested-component",
                  'bom-ref': "nested-nested-bom-ref",
                  version: "1.2.3"
                }
              ]
            }
          ],
          licenses: [
            { 
              license: {
                id: "MIT"
              }
            },
            {
              license: {
                name: "Custom License",
                acknowledgement: Enums.LicenseAcknowledgement.Declared,
                text: {
                  contentType: "text/plain",
                  content: "Custom License Text"
                },
                url: "https://example.com/custom-license",
                properties: [
                  {
                    name: "custom-property",
                    value: "custom-value"
                  }
                ]
              }
            }
          ]
        }
      ]
    }
    const denormalized = denormalizer.deserialize(JSON.stringify(withComponents))
    const normalized = jsonSerializer.serialize(denormalized)
    const roundTrippedDenormalized = denormalizer.deserialize(normalized)
    const roundTrippedNormalized = jsonSerializer.serialize(
      roundTrippedDenormalized,
    )
    assert.deepEqual(denormalized, roundTrippedDenormalized)
    assert.equal(normalized, roundTrippedNormalized)
    const actual = JSON.parse(normalized)
    assert.deepEqual(actual, { ...actual, ...withComponents })
  })
})
