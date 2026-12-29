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

const assert = require('node:assert')

const { suite, test } = require('mocha')

const {
  Enums: { ExternalReferenceType },
  Models: { ExternalReference },
  Serialize: {
    JSON: { Normalize: { Factory: JsonNormalizeFactory } },
    XML: { Normalize: { Factory: XmlNormalizeFactory } }
  },
  Spec: { Spec1dot2, Spec1dot7 }
} = require('../../')

suite('Serialize ExternalReference type the spec version does not support', () => {
  const unsupported = ExternalReferenceType.RFC9116 // added in CycloneDX 1.6

  for (const [spec, expected] of [
    [Spec1dot2, ExternalReferenceType.Other],
    [Spec1dot7, unsupported]
  ]) {
    test(`JSON ${spec.version} renders it as '${expected}'`, () => {
      const ref = new ExternalReference('https://example.com', unsupported)

      const normalized = new JsonNormalizeFactory(spec).makeForExternalReference().normalize(ref, {})

      assert.strictEqual(normalized.type, expected)
      assert.strictEqual(ref.type, unsupported)
    })

    test(`XML ${spec.version} renders it as '${expected}'`, () => {
      const ref = new ExternalReference('https://example.com', unsupported)

      const normalized = new XmlNormalizeFactory(spec).makeForExternalReference().normalize(ref, {}, 'reference')

      assert.strictEqual(normalized.attributes.type, expected)
      assert.strictEqual(ref.type, unsupported)
    })
  }
})
