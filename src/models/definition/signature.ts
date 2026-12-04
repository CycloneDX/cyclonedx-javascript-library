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

import { PublicKey } from "./publicKey";


export interface OptionalSignerProperties {
  keyId?: string
  publicKey?: PublicKey
  certificatePath?: string[]
  excludes?: string[]
}

export abstract class Signature {}

export class Signer extends Signature {
  algorithm: string
  keyId?: string
  publicKey?: PublicKey
  certificatePath?: string[]
  excludes?: string[]
  value: string

  constructor(algorithm: string, value: string, op: OptionalSignerProperties = {}) {
    super()
    this.algorithm = algorithm
    this.keyId = op.keyId
    this.publicKey = op.publicKey
    this.certificatePath = op.certificatePath
    this.excludes = op.excludes
    this.value = value
  }

}

export class Signers extends Signature {
  constructor(public readonly signers: SignatureRepository) {
    super()
  }
}

export class Chain extends Signature {
  constructor(public readonly chain: SignatureRepository) {
    super()
  }
}

// SignatureRepository is not sortable, as the signature order is crucial
export class SignatureRepository extends Array<Signer> {}

