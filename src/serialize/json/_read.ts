import { isObject } from '../../_helpers/object';
import { isInteger, isNonNegativeInteger, isPositiveInteger } from '../../types';

export type Decoder<T> = (value: unknown, path: JsonPath) => T

export interface ReadOptions {
  rejectUnknownProperties?: boolean
}
export class JsonPath {
  constructor(readonly path: string, readonly options: ReadOptions) {}
  key(key: string): JsonPath { return new JsonPath(`${this.path}.${key}`, this.options) }
  index(i: number): JsonPath { return new JsonPath(`${this.path}[${i}]`, this.options) }
  toString(): string { return this.path }
}

export class ObjectReader<K extends string = string> {
  readonly #data: Record<string, unknown>
  readonly #read = new Set<string>()
  readonly path: JsonPath

  constructor(value: unknown, path: JsonPath) {
    if (!isObject(value)) {
      panic(path, `expected an object`)
    }
    this.#data = value;
    this.path = path;
  }

  #markRead (key: K): void {
    if (this.#read.has(key)) {
      // should never be reached
      return
    }
    this.#read.add(key)
  }

  has(key: string): boolean {
    return Object.hasOwn(this.#data, key) && this.#data[key] !== undefined
  }

  required<T>(key: K, decode: Decoder<T>): T {
    this.#markRead(key)
    return decode(Object.hasOwn(this.#data, key) ? this.#data[key] : undefined, this.path.key(key))
  }

  optional<T>(key: K, decode: Decoder<T>): T | undefined {
    if (this.has(key)) {
      return this.required(key, decode)
    }
    this.#markRead(key)
    return undefined
  }

  array<T> (key: K, decode: Decoder<T>): T[] {
    return this.optional(key, array(decode)) ?? []
  }

  finish(): void {
    for (const key of Object.keys(this.#data)) {
      if (!this.#read.has(key)) {
        panic(this.path.key(key), 'unsupported property')
      }
    }
  }
}


export function object<T, K extends string = string>(decode: (reader: ObjectReader<K>) => T): Decoder<T> {
  return (value, path) => {
    const reader = new ObjectReader<K>(value, path)
    const decoded = decode(reader)
    if (path.options.rejectUnknownProperties) {
      reader.finish()
    }
    return decoded
  }
}

export function string(value: unknown, path: JsonPath): string {
  if (typeof value !== 'string') {
    panic(path, `expected string`)
  }
  return value
}

export function boolean(value: unknown, path: JsonPath): boolean {
  if (typeof value !== 'boolean') {
    panic(path, `expected boolean`)
  }
  return value
}

export function number(value: unknown, path: JsonPath): number {
  if (typeof value !== 'number') {
    panic(path, `expected number`)
  }
  return value
}

export function integer(value: unknown, path: JsonPath): number {
  if (!isInteger(value)) {
    panic(path, `expected integer`)
  }
  return value
}

export function positiveInteger(value: unknown, path: JsonPath): number {
  if (!isPositiveInteger(value)) {
    panic(path, `expected positive integer`)
  }
  return value
}

export function nonNegativeInteger(value: unknown, path: JsonPath): number {
  if (!isNonNegativeInteger(value)) {
    panic(path, `expected non-negative integer`)
  }
  return value
}

export function enumeration<T>(mapping: Record<string, T>): Decoder<T> {
  return (value: unknown, path: JsonPath): T => {
    const result = Object.values(mapping).find(item => item === value)
    if (result === undefined) {
      panic(path, `unsupported value`)
    }
    return result;
  }
}

export function array<T>(decode: Decoder<T>): Decoder<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) {
      panic(path, `expected array`)
    }
    return value.map((item: unknown, index: number) => decode(item, path.index(index)))
  }
}

export function date(value: unknown, path: JsonPath): Date {
  const result = new Date(string(value, path))
  if (Number.isNaN(result.getTime())) {
    panic(path, `invalid date`)
  }
  return result
}

export function panic(path: JsonPath, msg: string): never {
  throw new TypeError(`${path.toString()}: ${msg}`)
}
