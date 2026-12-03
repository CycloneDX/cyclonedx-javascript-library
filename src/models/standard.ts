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

import { Comparable, SortableComparables } from '../_helpers/sortable';
import { BomRef, BomRefRepository } from './bomRef'
import { ExternalReferenceRepository } from './externalReference'
import { RequirementRepository } from './requirement';
import type { Signature } from './signature';

export interface OptionalStandardProperties {
  bomRef?: BomRef
  name?: string
  version?: string
  description?: string
  owner?: string
  requirements?: RequirementRepository
  levels?: StandardLevelRepository
  externalReferences?: ExternalReferenceRepository
  signature?: Signature
}

export interface OptionalStandardLevelProperties {
  bomRef?: BomRef
  identifier?: string
  title?: string
  description?: string
  requirements?: BomRefRepository
}

export class StandardLevel implements Comparable<StandardLevel>{
  bomRef?: BomRef
  identifier?: string
  title?: string
  description?: string
  requirements: BomRefRepository

  constructor(op: OptionalStandardLevelProperties = {}) {
    this.bomRef = op.bomRef
    this.identifier = op.identifier
    this.title = op.title
    this.description = op.description
    this.requirements = op.requirements ?? new BomRefRepository()
  }

  compare (other: StandardLevel): number {
    /* eslint-disable @typescript-eslint/strict-boolean-expressions -- run compares in weighted order */
    return (this.identifier ?? '').localeCompare(other.identifier ?? '') ||
      (this.title ?? '').localeCompare(other.title ?? '') ||
      (this.description ?? '').localeCompare(other.description ?? '')
    /* eslint-enable @typescript-eslint/strict-boolean-expressions */
  }
}

export class StandardLevelRepository extends SortableComparables<StandardLevel> {}


export class Standard implements Comparable<Standard> {
  bomRef?: BomRef
  name?: string
  version?: string
  description?: string
  owner?: string
  requirements: RequirementRepository
  levels: StandardLevelRepository
  externalReferences: ExternalReferenceRepository
  signature?: Signature

  constructor(op: OptionalStandardProperties = {}) {
    this.bomRef = op.bomRef
    this.name = op.name
    this.version = op.version
    this.description = op.description
    this.owner = op.owner
    this.requirements = op.requirements ?? new RequirementRepository()
    this.levels = op.levels ?? new StandardLevelRepository()
    this.externalReferences = op.externalReferences ?? new ExternalReferenceRepository()
    this.signature = op.signature
  }

  compare (other: Standard): number {
    /* eslint-disable @typescript-eslint/strict-boolean-expressions -- run compares in weighted order */
    return (this.name ?? '').localeCompare(other.name ?? '') ||
      (this.version ?? '').localeCompare(other.version ?? '') ||
      (this.description ?? '').localeCompare(other.description ?? '') ||
      (this.owner ?? '').localeCompare(other.owner ?? '') ||
      (this.requirements.compare(other.requirements)) ||
      (this.levels.compare(other.levels)) ||
      (this.externalReferences.compare(other.externalReferences))
    /* eslint-enable @typescript-eslint/strict-boolean-expressions */
  }

}

export class StandardRepository extends SortableComparables<Standard> {}
