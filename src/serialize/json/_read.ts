import { isObject } from '../../_helpers/object';

export type Decoder<T> = (value: unknown) => T

export class ObjectReader<K extends string = string> {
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
    return this.optional(key, array(decode)) ?? []
  }
}


export function object<T, K extends string = string>(decode: (reader: ObjectReader<K>) => T): Decoder<T> {
  return (value) => {
    const reader = new ObjectReader<K>(value)
    return decode(reader)
  }
}

export function string(value: unknown): string {
  if (typeof value !== 'string') {
    throw new TypeError(`expected string`)
  }
  return value
}

export function enumeration<T>(mapping: Record<string, T>): Decoder<T> {
  return (value: unknown): T => {
    const result = Object.values(mapping).find(item => item === value)
    if (result === undefined) {
      throw new TypeError('unsupported value')
    }
    return result;
  }
}

export function integer(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`expected integer`)
  }
  return value
}

export function array<T>(decode: Decoder<T>): Decoder<T[]> {
  return (value) => {
    if (!Array.isArray(value)) {
      throw new TypeError(`expected array`)
    }
    return value.map((item: unknown) => decode(item))
  }
}
