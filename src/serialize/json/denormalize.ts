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
import type { Decoder, ObjectReader } from './_read'
import { JsonPath, object, string, enumeration, integer, panic, array, boolean, date, positiveInteger, number, nonNegativeInteger } from './_read'
import { Version } from '../../spec/enums'
import { CweRepository } from '../../types/cwe'
import { Normalized } from './types';
import { isObject } from '../../_helpers/object';

// #region Common decoders
const contact = object<Models.OrganizationalContact, keyof Normalized.OrganizationalContact>(d =>
  new Models.OrganizationalContact(
    {
      name: d.optional('name', string),
      email: d.optional('email', string),
      phone: d.optional('phone', string)
    } satisfies Record<keyof Models.OptionalOrganizationalContactProperties, unknown>
  )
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
    } satisfies Record<keyof Models.OptionalAttachmentProperties, unknown>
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
    } satisfies Record<keyof Models.OptionalExternalReferenceProperties, unknown>
  )
})

const swid = object<Models.SWID, keyof Normalized.SWID>(d =>
  new Models.SWID(
    d.required('tagId', string),
    d.required('name', string),
    {
      version: d.optional('version', string),
      tagVersion: d.optional('tagVersion', nonNegativeInteger),
      patch: d.optional('patch', boolean),
      text: d.optional('text', attachment),
      url: d.optional('url', string)
    } satisfies Record<keyof Models.OptionalSWIDProperties, unknown>
  )
)

const organization = object<Models.OrganizationalEntity, keyof Normalized.OrganizationalEntity>(d =>
  new Models.OrganizationalEntity(
    {
      name: d.optional('name', string),
      url: new Set(d.array('url', string)),
      contact: new Models.OrganizationalContactRepository(d.array('contact', contact))
    } satisfies Record<keyof Models.OptionalOrganizationalEntityProperties, unknown>
  )
)

const evidence = object<Models.ComponentEvidence, keyof Normalized.ComponentEvidence>(d =>
  new Models.ComponentEvidence(
    {
      licenses: new Models.LicenseRepository(d.array('licenses', license)),
      copyright: new Models.CopyrightRepository(d.array('copyright',
        object(c => c.required('text', string))))
    } satisfies Record<keyof Models.OptionalComponentEvidenceProperties, unknown>
  )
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
      } satisfies Record<keyof Models.OptionalNamedLifecycleProperties, unknown>
    )
  )(value, path)
}

const legacyTool: Decoder<Models.Tool> = object<Models.Tool, keyof Normalized.Tool>(d =>
  new Models.Tool(
    {
      vendor: d.optional('vendor', string),
      name: d.optional('name', string),
      version: d.optional('version', string),
      hashes: d.optional('hashes', hashes),
      externalReferences: new Models.ExternalReferenceRepository(d.array('externalReferences', externalReference))
    } satisfies Record<keyof Models.OptionalToolProperties, unknown>
  )
)

const source = object<Models.Vulnerability.Source, keyof Normalized.Vulnerability.Source>(d =>
  new Models.Vulnerability.Source(
    {
      name: d.optional('name', string),
      url: d.optional('url', string)
    } satisfies Record<keyof Models.Vulnerability.OptionalSourceProperties, unknown>
  )
)

const rating = object<Models.Vulnerability.Rating, keyof Normalized.Vulnerability.Rating>(d =>
  new Models.Vulnerability.Rating(
    {
      source: d.optional('source', source),
      score: d.optional('score', number),
      severity: d.optional('severity', enumeration(Enums.Vulnerability.Severity)),
      method: d.optional('method', enumeration(Enums.Vulnerability.RatingMethod)),
      vector: d.optional('vector', string),
      justification: d.optional('justification', string)
    } satisfies Record<keyof Models.Vulnerability.OptionalRatingProperties, unknown>
  )
)

const analysis = object<Models.Vulnerability.Analysis, keyof Normalized.Vulnerability.Analysis>(d =>
  new Models.Vulnerability.Analysis(
    {
      state: d.optional('state', enumeration(Enums.Vulnerability.AnalysisState)),
      justification: d.optional('justification', enumeration(Enums.Vulnerability.AnalysisJustification)),
      response: new Enums.Vulnerability.AnalysisResponseRepository(d.array('response', enumeration(Enums.Vulnerability.AnalysisResponse))),
      detail: d.optional('detail', string)
    } satisfies Record<keyof Models.Vulnerability.OptionalAnalysisProperties, unknown>
  )
)

const affectedVersion: Decoder<Models.Vulnerability.AffectedVersion> = (value, path) => {
  const options = (d: ObjectReader) => ({
    status: d.optional('status', enumeration(Enums.Vulnerability.AffectStatus))
  } satisfies Record<keyof Models.Vulnerability.OptionalAffectedVersionProperties, unknown>)

  if (isObject(value) && 'version' in value) {
    return object<Models.Vulnerability.AffectedSingleVersion, keyof Normalized.Vulnerability.AffectedSingleVersion>(d =>
      new Models.Vulnerability.AffectedSingleVersion(
        d.required('version', string),
        options(d)
      )
    )(value, path)
  }
  return object<Models.Vulnerability.AffectedVersionRange, keyof Normalized.Vulnerability.AffectedVersionRange>(d =>
    new Models.Vulnerability.AffectedVersionRange(
      d.required('range', string),
      options(d)
    )
  )(value, path)
}


// #endregion Common decoders

export interface BomDenormalizerOptions {
  strictRefs?: boolean
  strictProps?: boolean
}

export class BomDenormalizer {

  denormalize(data: unknown, options: BomDenormalizerOptions) {
    return new Context(options).decode(data);
  }
}


class Context {
  #bomRef: BomRefRegistry

  constructor(readonly options: BomDenormalizerOptions) {
    this.#bomRef = new BomRefRegistry(options);
  }

  decode(data: unknown): Models.Bom {
    return object<Models.Bom, keyof Normalized.Bom>(d => {
      if (d.required('bomFormat', string) !== 'CycloneDX') {
        panic(d.path.key('bomFormat'), `expected CycloneDX`)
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
      const bom = new Models.Bom(
        {
          // TODO: use a positive integer decoder?
          version: d.optional('version', integer),
          serialNumber: d.optional('serialNumber', string),
          metadata: d.optional('metadata', this.#decoders.metadata),
          components: new Models.ComponentRepository(d.array('components', this.#decoders.component)),
          services: new Models.ServiceRepository(d.array('services', this.#decoders.service)),
          vulnerabilities: new Models.Vulnerability.VulnerabilityRepository(d.array('vulnerabilities', this.#decoders.vulnerability)),
        } satisfies Record<
          keyof Models.OptionalBomProperties,
          unknown
        >
      )

      d.array('dependencies', this.#decoders.dependency)

      return bom;
    })(data, new JsonPath('$', { rejectUnknownProperties: this.options.strictProps }))
  }

  readonly #decoders: {
    component: Decoder<Models.Component>
    metadata: Decoder<Models.Metadata>
    service: Decoder<Models.Service>
    tools: Decoder<Models.Tools>,
    vulnerability: Decoder<Models.Vulnerability.Vulnerability>,
    affect: Decoder<Models.Vulnerability.Affect>,
    dependency: Decoder<Normalized.Dependency>
  } = {
    metadata: object<Models.Metadata, keyof Normalized.Metadata>(d =>
      new Models.Metadata(
        {
          timestamp: d.optional('timestamp', date),
          lifecycles: new Models.LifecycleRepository(d.array('lifecycles', lifecycle)),
          tools: d.optional('tools', this.#decoders.tools),
          authors: new Models.OrganizationalContactRepository(d.array('authors', contact)),
          component: d.optional('component', this.#decoders.component),
          manufacture: d.optional('manufacture', organization),
          supplier: d.optional('supplier', organization),
          licenses: new Models.LicenseRepository(d.array('licenses', license)),
          properties: new Models.PropertyRepository(d.array('properties', property))
        } satisfies Record<
          keyof Models.OptionalMetadataProperties,
          unknown
        >
      )
    ),

    component: object<Models.Component, keyof Normalized.Component>(d => {
      const component = new Models.Component(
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
        } satisfies Record<
          Exclude<keyof Models.OptionalComponentProperties, 'dependencies'>,
          unknown
        >
      )
      if (!d.path.toString().includes('$.metadata.tools')) {
        this.#bomRef.register(component, d.path)
      } else {
        console.log(`Skipping BOM ref registration for component at path: ${d.path}, name: ${component.name}`)
      }
      return component
    }),

    service: object<Models.Service, keyof Normalized.Service>(d => {
      const service = new Models.Service(
        d.required('name', string),
        {
          bomRef: d.optional('bom-ref', string),
          provider: d.optional('provider', organization),
          group: d.optional('group', string),
          version: d.optional('version', string),
          description: d.optional('description', string),
          licenses: new Models.LicenseRepository(d.array('licenses', license)),
          externalReferences: new Models.ExternalReferenceRepository(d.array('externalReferences', externalReference)),
          properties: new Models.PropertyRepository(d.array('properties', property)),
          services: new Models.ServiceRepository(d.array('services', this.#decoders.service))
        } satisfies Record<Exclude<keyof Models.OptionalServiceProperties, 'dependencies'>, unknown>
      )
      if (!d.path.toString().includes('$.metadata.tools')) {
        this.#bomRef.register(service, d.path)
      }
      return service
    }),

    tools: (value, path) =>
      Array.isArray(value)
        // The incoming value is an arr of legacy tools and transformed into the new tools model
        ? new Models.Tools(
            {
              tools: new Models.ToolRepository(array(legacyTool)(value, path))
            } satisfies Record<Exclude<keyof Models.OptionalToolsProperties, 'components' | 'services'>, unknown>
          )
        : object<Models.Tools, keyof Normalized.Tools>(d =>
            new Models.Tools(
              {
                components: new Models.ComponentRepository(d.array('components', this.#decoders.component)),
                services: new Models.ServiceRepository(d.array('services', this.#decoders.service))
              } satisfies Record<Exclude<keyof Models.OptionalToolsProperties, 'tools'>, unknown>
            )
          )(value, path),

    vulnerability: object<Models.Vulnerability.Vulnerability, keyof Normalized.Vulnerability>(d =>
      new Models.Vulnerability.Vulnerability(
        {
          bomRef: d.optional('bom-ref', string),
          id: d.optional('id', string),
          source: d.optional('source', source),
          references: new Models.Vulnerability.ReferenceRepository(d.array('references',
            object(r => new Models.Vulnerability.Reference(r.required('id', string), r.required('source', source))))),
          ratings: new Models.Vulnerability.RatingRepository(d.array('ratings', rating)),
          cwes: new CweRepository(d.array('cwes', positiveInteger)),
          description: d.optional('description', string),
          detail: d.optional('detail', string),
          recommendation: d.optional('recommendation', string),
          advisories: new Models.Vulnerability.AdvisoryRepository(d.array('advisories',
            object(a => new Models.Vulnerability.Advisory(a.required('url', string), { title: a.optional('title', string) })))),
          created: d.optional('created', date),
          published: d.optional('published', date),
          updated: d.optional('updated', date),
          credits: d.optional('credits', object(c => new Models.Vulnerability.Credits({
            organizations: new Models.OrganizationalEntityRepository(c.array('organizations', organization)),
            individuals: new Models.OrganizationalContactRepository(c.array('individuals', contact))
          }))),
          tools: d.optional('tools', this.#decoders.tools),
          analysis: d.optional('analysis', analysis),
          affects: new Models.Vulnerability.AffectRepository(d.array('affects', this.#decoders.affect)),
          properties: new Models.PropertyRepository(d.array('properties', property))
        } satisfies Record<keyof Models.Vulnerability.OptionalVulnerabilityProperties, unknown>
      )
    ),

    affect: object<Models.Vulnerability.Affect, keyof Normalized.Vulnerability.Affect>(d => {
      const ref = d.required('ref', string)
      // TODO: should we try to resolve the link ref?
      return new Models.Vulnerability.Affect(
        Models.BomLinkElement.isValid(ref) ? new Models.BomLinkElement(ref) : new Models.BomRef(ref),
        {
          versions: new Models.Vulnerability.AffectedVersionRepository(d.array('versions', affectedVersion))
        } satisfies Record<keyof Models.Vulnerability.OptionalAffectProperties, unknown>
      )
    }),

    dependency: (value, path)=> {
      const dependency = object<Normalized.Dependency, keyof Normalized.Dependency>(d => ({
        ref: d.required('ref', string),
        dependsOn: d.array('dependsOn', string)
      }))(value, path)

      const owner = this.#bomRef.resolveOwner(dependency.ref, path.key('ref'))
      for (const [i, target] of (dependency.dependsOn ?? []).entries()) {
        const resolvedRef = this.#bomRef.resolve(target, path.key(`dependsOn[${i}]`));
        if (resolvedRef) {
          owner?.dependencies.add(resolvedRef)
        }
      }
      return dependency;
    }

  }

}

// TODO: clarify whether vulnerabilities should be registered
type RefModel =
  | Models.Component
  | Models.Service

type DependencyOwner = Models.Component | Models.Service

interface BomRefRegistryOptions {
  strictRefs?: boolean
}

class BomRefRegistry {
  readonly #refs = new Map<string, Models.BomRef>()
  readonly #owners = new Map<string, DependencyOwner>()

  constructor(readonly options: BomRefRegistryOptions = {}) {}

  register(model: RefModel, path: JsonPath): void {
    const ref = model.bomRef.value
    if (ref === undefined) {
      return
    }
    if (this.options.strictRefs && (ref.length === 0 || this.#refs.has(ref))) {
      panic(path.key('bom-ref'), 'empty or duplicate reference')
    }

    this.#refs.set(ref, model.bomRef)

    if (model instanceof Models.Component || model instanceof Models.Service) {
      this.#owners.set(ref, model)
    }
  }

  resolve(ref: string, path: JsonPath): Models.BomRef | undefined {
    const result = this.#refs.get(ref)
    if (this.options.strictRefs && result === undefined) {
      panic(path, `unresolved reference: ${ref}`)
    }
    return result
  }

  resolveOwner(ref: string, path: JsonPath): DependencyOwner | undefined {
    const result = this.#owners.get(ref)
    if (this.options.strictRefs && result === undefined) {
      panic(path, `unresolved dependency owner: ${ref}`)
    }
    return result
  }
}

