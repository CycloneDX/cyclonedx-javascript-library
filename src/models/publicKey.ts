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

import { KeyType, CurveName } from '../enums'


export abstract class PublicKey<T extends KeyType = KeyType>{
  constructor(public readonly kty: T) {}
}

export class EcPublicKey extends PublicKey<KeyType.EC> {
  crv: CurveName.P_256 | CurveName.P_384 | CurveName.P_521
  x: string
  y: string

  constructor(crv: CurveName.P_256 | CurveName.P_384 | CurveName.P_521, x: string, y: string) {
    super(KeyType.EC)
    this.crv = crv
    this.x = x
    this.y = y
  }
}

export class OkpPublicKey extends PublicKey<KeyType.OKP> {
  crv: CurveName.Ed25519 | CurveName.Ed448
  x: string

  constructor(crv: CurveName.Ed25519 | CurveName.Ed448, x: string) {
    super(KeyType.OKP)
    this.crv = crv
    this.x = x
  }
}

export class RsaPublicKey extends PublicKey<KeyType.RSA> {
  n: string
  e: string

  constructor(n: string, e: string) {
    super(KeyType.RSA)
    this.n = n
    this.e = e
  }
}
