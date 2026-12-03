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

import type { Comparable } from "../../_helpers/sortable";
import { SortableComparables } from "../../_helpers/sortable";
import type { BomRef } from '../bomRef'
import { PropertyRepository } from '../property'
import { ExternalReferenceRepository } from '../externalReference'

export interface OptionalRequirementProperties {
  bomRef?: BomRef
  identifier?: string
  title?: string
  text?: string
  descriptions?: string[]
  openCre?: string[]
  parent?: BomRef
  properties?: PropertyRepository
  externalReferences?: ExternalReferenceRepository
}

export class Requirement implements Comparable<Requirement> {
  bomRef?: BomRef
  identifier?: string
  title?: string
  text?: string
  descriptions?: string[]
  openCre?: string[]
  parent?: BomRef
  properties: PropertyRepository
  externalReferences: ExternalReferenceRepository

  constructor(op: OptionalRequirementProperties = {}) {
    this.bomRef = op.bomRef
    this.identifier = op.identifier
    this.title = op.title
    this.text = op.text
    this.descriptions = op.descriptions
    this.openCre = op.openCre
    this.parent = op.parent
    this.properties = op.properties ?? new PropertyRepository()
    this.externalReferences = op.externalReferences ?? new ExternalReferenceRepository()
  }

  compare (other: Requirement): number {
    /* eslint-disable @typescript-eslint/strict-boolean-expressions -- run compares in weighted order */
    return (this.identifier ?? '').localeCompare(other.identifier ?? '') ||
      (this.title ?? '').localeCompare(other.title ?? '') ||
      (this.text ?? '').localeCompare(other.text ?? '') ||
      (this.properties.compare(other.properties)) ||
      (this.externalReferences.compare(other.externalReferences))
    /* eslint-enable @typescript-eslint/strict-boolean-expressions */
  }
}

export class RequirementRepository extends SortableComparables<Requirement> {}
