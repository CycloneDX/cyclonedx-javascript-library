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

import { Comparable, SortableComparables } from '../../_helpers/sortable';
import { BomRef } from '../bomRef'
import { ExternalReferenceRepository } from '../externalReference'
import { LevelRepository } from './level';
import { RequirementRepository } from './requirement';
import type { Signature } from './signature';

export interface OptionalStandardProperties {
  bomRef?: BomRef
  name?: string
  version?: string
  description?: string
  owner?: string
  requirements?: RequirementRepository
  levels?: LevelRepository
  externalReferences?: ExternalReferenceRepository
  signature?: Signature
}

export class Standard implements Comparable<Standard> {
  bomRef?: BomRef
  name?: string
  version?: string
  description?: string
  owner?: string
  requirements: RequirementRepository
  levels: LevelRepository
  externalReferences: ExternalReferenceRepository
  signature?: Signature

  constructor(op: OptionalStandardProperties = {}) {
    this.bomRef = op.bomRef
    this.name = op.name
    this.version = op.version
    this.description = op.description
    this.owner = op.owner
    this.requirements = op.requirements ?? new RequirementRepository()
    this.levels = op.levels ?? new LevelRepository()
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
