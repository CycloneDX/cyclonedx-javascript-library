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

import { JSF } from '../../enums'


export abstract class PublicKey<T extends JSF.KeyType = JSF.KeyType>{
  constructor(public readonly kty: T) {}
}

export class EcPublicKey extends PublicKey<JSF.KeyType.EC> {
  crv: JSF.PublicKeyCRV.P_256 | JSF.PublicKeyCRV.P_384 | JSF.PublicKeyCRV.P_521
  x: string
  y: string

  constructor(crv: JSF.PublicKeyCRV.P_256 | JSF.PublicKeyCRV.P_384 | JSF.PublicKeyCRV.P_521, x: string, y: string) {
    super(JSF.KeyType.EC)
    this.crv = crv
    this.x = x
    this.y = y
  }
}

export class OkpPublicKey extends PublicKey<JSF.KeyType.OKP> {
  crv: JSF.PublicKeyCRV.Ed25519 | JSF.PublicKeyCRV.Ed448
  x: string

  constructor(crv: JSF.PublicKeyCRV.Ed25519 | JSF.PublicKeyCRV.Ed448, x: string) {
    super(JSF.KeyType.OKP)
    this.crv = crv
    this.x = x
  }
}

export class RsaPublicKey extends PublicKey<JSF.KeyType.RSA> {
  n: string
  e: string

  constructor(n: string, e: string) {
    super(JSF.KeyType.RSA)
    this.n = n
    this.e = e
  }
}
