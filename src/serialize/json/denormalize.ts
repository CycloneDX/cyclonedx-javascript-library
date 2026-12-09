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

import { isObject } from '../../_helpers/object';
import * as Enums from '../../enums';
import * as Models from '../../models'
import { Version } from '../../spec/enums'
import { Normalized } from './types';


export class BomDenormalizer {

  denormalize(data: unknown) {
    return new Context().decode(data);
  }
}


class Context {

  decode(data: unknown): Models.Bom {
    return object<Models.Bom, keyof Normalized.Bom>(d => {
      if (d.required('bomFormat', decoder.string) !== 'CycloneDX') {
        throw new TypeError(`expected CycloneDX for bomFormat`)
      }

      d.required('specVersion', decoder.enum({
        v1dot2: Version.v1dot2,
        v1dot3: Version.v1dot3,
        v1dot4: Version.v1dot4,
        v1dot5: Version.v1dot5,
        v1dot6: Version.v1dot6,
        v1dot7: Version.v1dot7
      }))

      d.optional('$schema', decoder.string)

      return new Models.Bom(
        {
          version: d.optional('version', decoder.integer),
          serialNumber: d.optional('serialNumber', decoder.string),
          components: new Models.ComponentRepository(d.array('components', this.#decoders.component))
        }
      )
    })(data)
  }



  readonly#decoders: {
    component: Decoder<Models.Component>
  } = {
    component: object<Models.Component, keyof Normalized.Component>(d => {
      return new Models.Component(
        d.required('type', decoder.enum(Enums.ComponentType)),
        d.required('name', decoder.string),
        {
          bomRef: d.optional('bom-ref', decoder.string),
          author: d.optional('author', decoder.string),
          copyright: d.optional('copyright', decoder.string),
          description: d.optional('description', decoder.string),
          group: d.optional('group', decoder.string),
          publisher: d.optional('publisher', decoder.string),
          purl: d.optional('purl', decoder.string),
          scope: d.optional('scope', decoder.enum(Enums.ComponentScope)),
          version: d.optional('version', decoder.string),
          cpe: d.optional('cpe', decoder.string),
          components: new Models.ComponentRepository(d.array('components', this.#decoders.component))
        }
      )
    })
  }

}

export type Decoder<T> = (value: unknown) => T

class ObjectReader<K extends string = string> {
  readonly #data: Record<string, unknown>
  readonly #read = new Set<string>()

  constructor(value: unknown) {
    if (!isObject(value)) {
      throw new TypeError(`ObjectReader: expected an object`)
    }
    this.#data = value;
  }

  has(key: string): boolean {
    return Object.hasOwn(this.#data, key) && this.#data[key] !== undefined
  }

  required<T>(key: K, decode: Decoder<T>): T {
    this.#read.add(key)
    return decode(Object.hasOwn(this.#data, key) ? this.#data[key] : undefined)
  }

  optional<T>(key: K, decode: Decoder<T>): T | undefined {
    this.#read.add(key)
    return this.has(key) ? this.required(key, decode) : undefined
  }

  array<T> (key: K, decode: Decoder<T>): T[] {
    return this.optional(key, decoder.array(decode)) ?? []
  }
}


function object<T, K extends string = string>(decode: (reader: ObjectReader<K>) => T): Decoder<T> {
  return (value) => {
    const reader = new ObjectReader<K>(value)
    return decode(reader)
  }
}

const decoder = {
  string: (value: unknown): string => {
    if (typeof value !== 'string') {
      throw new TypeError(`expected string`)
    }
    return value
  },
  enum: <T>(mapping: Record<string, T>): Decoder<T> => {
    return (value: unknown): T => {
      const result = Object.values(mapping).find(item => item === value)
      if (result === undefined) {
        throw new TypeError('unsupported value')
      }
      return result;
    }
  },
  integer: (value: unknown): number => {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new TypeError(`expected integer`)
    }
    return value
  },
  array: <T>(decode: Decoder<T>): Decoder<T[]> => {
    return (value) => {
      if (!Array.isArray(value)) {
        throw new TypeError(`expected array`)
      }
      return value.map((item: unknown) => decode(item))
    }
  }
}
