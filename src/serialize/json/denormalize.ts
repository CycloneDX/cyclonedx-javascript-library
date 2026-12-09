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

/* eslint max-lines: 'off' -- mappings for the supported models */


import * as Enums from '../../enums';
import * as Models from '../../models'
import type { Decoder } from './_read'
import { object, string, enumeration, integer, panic, array, boolean, date } from './_read'
import { Version } from '../../spec/enums'
import { Normalized } from './types';
import { isObject } from '../../_helpers/object';

// #region Common decoders
const contact = object<Models.OrganizationalContact, keyof Normalized.OrganizationalContact>(d =>
  new Models.OrganizationalContact({
    name: d.optional('name', string),
    email: d.optional('email', string),
    phone: d.optional('phone', string)
  })
)

const property = object<Models.Property, keyof Normalized.Property>(d =>
  new Models.Property(
    d.required('name', string),
    d.optional('value', string) ?? ''
  )
)

const attachment = object<Models.Attachment, keyof Normalized.Attachment>(d =>
  new Models.Attachment(
    d.optional('content', string) ?? '',
    {
      contentType: d.optional('contentType', string),
      encoding: d.optional('encoding', enumeration(Enums.AttachmentEncoding))
    }
  )
)

const licenseExpression = object<Models.LicenseExpression, keyof Normalized.LicenseExpression>(d => {
  const result = new Models.LicenseExpression(d.required('expression', string))
  result.acknowledgement = d.optional('acknowledgement', enumeration(Enums.LicenseAcknowledgement))
  return result
})

type LicenseBodyKeys = keyof Normalized.NamedLicense['license'] | keyof Normalized.SpdxLicense['license']

const namedOrSpdxLicense = object<Models.NamedLicense | Models.SpdxLicense, keyof Normalized.NamedLicense>(
  d => d.required('license', object<Models.NamedLicense | Models.SpdxLicense, LicenseBodyKeys>(l => {
    const id = l.optional('id', string)
    const options = {
      acknowledgement: l.optional('acknowledgement', enumeration(Enums.LicenseAcknowledgement)),
      text: l.optional('text', attachment),
      url: l.optional('url', string),
      properties: new Models.PropertyRepository(l.array('properties', property))
    }
    return id === undefined
      ? new Models.NamedLicense(l.required('name', string), options)
      : new Models.SpdxLicense(id, options)
  }))
)

const license: Decoder<Models.License> = (value, path) =>
  isObject(value) && Object.hasOwn(value, 'expression')
    ? licenseExpression(value, path)
    : namedOrSpdxLicense(value, path)

const hash: Decoder<Models.Hash> = object<Models.Hash, keyof Normalized.Hash>(d => [
  d.required('alg', enumeration(Enums.HashAlgorithm)),
  d.required('content', string)
])

const hashes: Decoder<Models.HashDictionary> = (value, path) => {
  const entries = array(hash)(value, path)
  const result = new Models.HashDictionary(entries)
  if (result.size !== entries.length) {
    panic(path, 'duplicate hash algorithm')
  }
  return result
}

const externalReference = object<Models.ExternalReference, keyof Normalized.ExternalReference>(d => {
  const url = d.required('url', string)
  return new Models.ExternalReference(
    Models.BomLinkElement.isValid(url)
      ? new Models.BomLinkElement(url)
      : Models.BomLinkDocument.isValid(url) ? new Models.BomLinkDocument(url) : url,
    d.required('type', enumeration(Enums.ExternalReferenceType)),
    {
      comment: d.optional('comment', string),
      hashes: d.optional('hashes', hashes)
    }
  )
})

const swid = object<Models.SWID, keyof Normalized.SWID>(d =>
  new Models.SWID(
    d.required('tagId', string),
    d.required('name', string),
    {
      version: d.optional('version', string),
      tagVersion: d.optional('tagVersion', integer),
      patch: d.optional('patch', boolean),
      text: d.optional('text', attachment),
      url: d.optional('url', string)
    }
  )
)

const organization = object<Models.OrganizationalEntity, keyof Normalized.OrganizationalEntity>(d =>
  new Models.OrganizationalEntity({
    name: d.optional('name', string),
    url: new Set(d.array('url', string)),
    contact: new Models.OrganizationalContactRepository(d.array('contact', contact))
  })
)

const evidence = object<Models.ComponentEvidence, keyof Normalized.ComponentEvidence>(d =>
  new Models.ComponentEvidence({
    licenses: new Models.LicenseRepository(d.array('licenses', license)),
    copyright: new Models.CopyrightRepository(d.array('copyright',
      object(c => c.required('text', string))))
  })
)

const lifecycle: Decoder<Models.Lifecycle> = (value, path) => {
  if (isObject(value) && Object.hasOwn(value, 'phase')) {
    return object<Models.Lifecycle, keyof Normalized.LifecyclePhase>(d =>
      // TODO: why is there no LifecyclePhase Model...?
      d.required('phase', enumeration(Enums.LifecyclePhase))
    )(value, path)
  }
  return object<Models.Lifecycle, keyof Normalized.NamedLifecycle>(d =>
    new Models.NamedLifecycle(
      d.required('name', string),
      {
        description: d.optional('description', string)
      }
    )
  )(value, path)
}


// #endregion Common decoders


export class BomDenormalizer {

  denormalize(data: unknown) {
    return new Context().decode(data);
  }
}

class Context {

  decode(data: unknown): Models.Bom {
    return object<Models.Bom, keyof Normalized.Bom>(d => {
      if (d.required('bomFormat', string) !== 'CycloneDX') {
        panic(`${d.path}.bomFormat`, `expected CycloneDX`)
      }

      d.required('specVersion', enumeration({
        v1dot2: Version.v1dot2,
        v1dot3: Version.v1dot3,
        v1dot4: Version.v1dot4,
        v1dot5: Version.v1dot5,
        v1dot6: Version.v1dot6,
        v1dot7: Version.v1dot7
      }))

      d.optional('$schema', string)
      // TODO: ensure tsc errors when a prop is missed, e.g. use "satisfies"
      return new Models.Bom(
        {
          version: d.optional('version', integer),
          serialNumber: d.optional('serialNumber', string),
          metadata: d.optional('metadata', this.#decoders.metadata),
          components: new Models.ComponentRepository(d.array('components', this.#decoders.component)),
        } satisfies Record<
          Exclude<keyof Models.OptionalBomProperties, 'services' | 'vulnerabilities'>,
          unknown
        >
      )
    })(data, '$')
  }


  readonly #decoders: {
    component: Decoder<Models.Component>
    metadata: Decoder<Models.Metadata>
  } = {
    metadata: object<Models.Metadata, keyof Normalized.Metadata>(d =>
      new Models.Metadata({
        timestamp: d.optional('timestamp', date),
        lifecycles: new Models.LifecycleRepository(d.array('lifecycles', lifecycle)),
        // tools: d.optional('tools', tools),
        authors: new Models.OrganizationalContactRepository(d.array('authors', contact)),
        component: d.optional('component', this.#decoders.component),
        manufacture: d.optional('manufacture', organization),
        supplier: d.optional('supplier', organization),
        licenses: new Models.LicenseRepository(d.array('licenses', license)),
        properties: new Models.PropertyRepository(d.array('properties', property))
      })
    ),

    component: object<Models.Component, keyof Normalized.Component>(d =>
      new Models.Component(
        d.required('type', enumeration(Enums.ComponentType)),
        d.required('name', string),
        {
          bomRef: d.optional('bom-ref', string),
          author: d.optional('author', string),
          authors: new Models.OrganizationalContactRepository(d.array('authors', contact)),
          copyright: d.optional('copyright', string),
          description: d.optional('description', string),
          group: d.optional('group', string),
          publisher: d.optional('publisher', string),
          purl: d.optional('purl', string),
          scope: d.optional('scope', enumeration(Enums.ComponentScope)),
          version: d.optional('version', string),
          // TODO: CPE decoder?
          cpe: d.optional('cpe', string),
          hashes: d.optional('hashes', hashes),
          properties: new Models.PropertyRepository(d.array('properties', property)),
          components: new Models.ComponentRepository(d.array('components', this.#decoders.component)),
          licenses: new Models.LicenseRepository(d.array('licenses', license)),
          externalReferences: new Models.ExternalReferenceRepository(d.array('externalReferences', externalReference)),
          supplier: d.optional('supplier', organization),
          swid: d.optional('swid', swid),
          evidence: d.optional('evidence', evidence)
        }
      )
    )
  }

}


