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

const assert = require('node:assert/strict')

const { describe, it } = require('mocha')

const { Models, Serialize, Spec, Validation, Enums } = require('../../')

function createBom () {
  const requirement = new Models.Definition.Requirement({ bomRef: new Models.BomRef('req-1'), identifier: 'R1', descriptions: ['Guidance'], openCre: ['CRE:123-456'] })
  const bom = new Models.Bom({
    definitions: new Models.Definition.Definition({
      standards: new Models.Definition.StandardRepository([
        new Models.Definition.Standard({
          bomRef: new Models.BomRef('standard'),
          name: 'Example',
          version: '1',
          description: 'Example standard',
          owner: 'Example owner',
          requirements: new Models.Definition.RequirementRepository([
            requirement,
            new Models.Definition.Requirement({
              bomRef: new Models.BomRef('child'),
              identifier: 'R2',
              parent: requirement.bomRef,
              properties: new Models.PropertyRepository([new Models.Property('key', 'value')]),
              externalReferences: new Models.ExternalReferenceRepository([
                new Models.ExternalReference('https://example.com/requirement', 'website')
              ])
            })
          ]),
          levels: new Models.Definition.LevelRepository([
            new Models.Definition.Level({ bomRef: new Models.BomRef('level'), identifier: 'L1', requirements: new Models.BomRefRepository([requirement.bomRef]) })
          ]),
          externalReferences: new Models.ExternalReferenceRepository([
            new Models.ExternalReference('https://example.com/standard', 'website')
          ])
        })
      ])
    })
  })
  return { bom, requirement }
}

function createBomWithSignature() {
  const { bom } = createBom()
  const [standard] = bom.definitions.standards
  const signer = new Models.Definition.Signer(
    'ES256',
    'signature',
    {
      certificatePath: ['path/to/cert'],
      excludes: [],
      keyId: 'key-id',
      publicKey: new Models.Definition.EcPublicKey(Enums.JSF.PublicKeyCRV['P-256'], 'x', 'y')
    }
  )
  standard.signature = new Models.Definition.Chain([
    signer
  ])
  return { bom, signer }
}

describe('integration: standard definitions', () => {
  for (const spec of [Spec.Spec1dot6, Spec.Spec1dot7]) {
    it(`serializes and validates JSON for ${spec.version}`, async () => {
      const { bom, requirement } = createBom()
      const serializer = new Serialize.JsonSerializer(new Serialize.JSON.Normalize.Factory(spec))
      const output = serializer.serialize(bom, { sortLists: true })
      const json = JSON.parse(output)
      const standard = json.definitions.standards[0]
      assert.equal(standard.requirements[0]['bom-ref'], 'req-1')
      assert.equal(standard.requirements[1].parent, standard.requirements[0]['bom-ref'])
      assert.deepEqual(standard.levels[0].requirements, [standard.requirements[0]['bom-ref']])
      assert.equal(requirement.bomRef.value, 'req-1')
      assert.equal(await new Validation.JsonStrictValidator(spec.version).validate(output), null)
    })

    it(`serializes and validates XML for ${spec.version}`, async () => {
      const { bom } = createBom()
      const serializer = new Serialize.XmlSerializer(new Serialize.XML.Normalize.Factory(spec))
      const output = serializer.serialize(bom)
      assert.match(output, /<definitions><standards><standard bom-ref="standard">/)
      assert.match(output, /<openCre>CRE:123-456<\/openCre>/)
      assert.equal(await new Validation.XmlValidator(spec.version).validate(output), null)
    })


    it(`serializes JSON signatures for ${spec.version}`, () => {
      const { bom, signer } = createBomWithSignature()
      const jsonSerializer = new Serialize.JsonSerializer(new Serialize.JSON.Normalize.Factory(spec))
      const json = JSON.parse(jsonSerializer.serialize(bom))
      assert.ok(json.definitions.standards[0].signature.chain.length > 0)
      assert.equal(json.definitions.standards[0].signature.chain[0].algorithm, signer.algorithm)
      assert.equal(json.definitions.standards[0].signature.chain[0].value, signer.value)
      assert.equal(json.definitions.standards[0].signature.chain[0].certificatePath[0], signer.certificatePath[0])
      assert.equal(json.definitions.standards[0].signature.chain[0].keyId, signer.keyId)
      assert.equal(json.definitions.standards[0].signature.chain[0].publicKey.curve, signer.publicKey.curve)
      assert.equal(json.definitions.standards[0].signature.chain[0].publicKey.x, signer.publicKey.x)
      assert.equal(json.definitions.standards[0].signature.chain[0].publicKey.y, signer.publicKey.y)
    })
  
    it(`rejects unsupported XML signatures and missing XML fields for ${spec.version}`, () => {
      const xmlSerializer = new Serialize.XmlSerializer(new Serialize.XML.Normalize.Factory(spec))
      const { bom } = createBomWithSignature()
      assert.throws(() => xmlSerializer.serialize(bom), /signatures cannot be serialized as XML/)
      const [standard] = bom.definitions.standards
      delete standard.signature
      delete standard.owner
      delete standard.description
      assert.throws(() => xmlSerializer.serialize(bom), /name, version, description or owner/)
    })
  }
})
