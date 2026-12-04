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

import { Comparable, SortableComparables } from "../../_helpers/sortable";
import { BomRef, BomRefRepository } from "../bomRef";

export interface OptionalLevelProperties {
  bomRef?: BomRef
  identifier?: string
  title?: string
  description?: string
  requirements?: BomRefRepository
}

export class Level implements Comparable<Level>{
  bomRef?: BomRef
  identifier?: string
  title?: string
  description?: string
  requirements: BomRefRepository

  constructor(op: OptionalLevelProperties = {}) {
    this.bomRef = op.bomRef
    this.identifier = op.identifier
    this.title = op.title
    this.description = op.description
    this.requirements = op.requirements ?? new BomRefRepository()
  }

  compare (other: Level): number {
    /* eslint-disable @typescript-eslint/strict-boolean-expressions -- run compares in weighted order */
    return (this.identifier ?? '').localeCompare(other.identifier ?? '') ||
      (this.title ?? '').localeCompare(other.title ?? '') ||
      (this.description ?? '').localeCompare(other.description ?? '')
    /* eslint-enable @typescript-eslint/strict-boolean-expressions */
  }
}

export class LevelRepository extends SortableComparables<Level> {}
