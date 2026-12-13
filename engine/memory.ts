// PLC memory: named variables, direct addresses and function block instances.
// IEC identifiers are case-insensitive, so every lookup key is upper-case.
import { createFb, fbType, type FbInstance } from './stdlib.js';
import {
  addressType,
  coerce,
  defaultValue,
  isElemType,
  normAddress,
  parseAddress,
  PlcError,
  type ElemType,
  type Value,
  type VarDecl,
} from './types.js';

export interface Slot {
  /** display name as first declared */
  name: string;
  type: string;
  elem?: ElemType; // set for elementary types
  isFb: boolean;
  value: Value | FbInstance;
  decl: VarDecl;
  address?: string;
  /** true for the plant's I/O tags */
  io?: 'in' | 'out';
}

export class Memory {
  private byName = new Map<string, Slot>();
  private byAddr = new Map<string, Slot>();
  private order: Slot[] = [];

  declare(d: VarDecl, io?: 'in' | 'out'): Slot {
    const key = d.name.toUpperCase();
    const addr = d.address ? normAddress(d.address) ?? undefined : undefined;
    if (d.address && !addr) throw new PlcError(`"${d.address}" is not a valid address. Use a form like %IX0.0, %QX0.1 or %IW2.`);
    const type = d.type.toUpperCase();
    const isFb = !!fbType(type);
    if (!isFb && !isElemType(type)) throw new PlcError(`Unknown type ${d.type} for ${d.name}.`);
    if (addr && isFb) throw new PlcError(`${d.name}: a function block instance cannot sit at an address.`);
    if (addr && !isFb) {
      const at = addressType(parseAddress(addr)!);
      const ok = at === 'BOOL' ? type === 'BOOL' : type !== 'BOOL';
      if (!ok) throw new PlcError(`${d.name} is ${type} but ${addr} holds a ${at === 'BOOL' ? 'single bit (BOOL)' : 'word'}.`);
    }

    const existing = this.byName.get(key);
    if (existing) {
      // Re-declaring a plant tag at the same address is allowed (an alias of the same signal).
      if (addr && existing.address === addr && existing.type === type) return existing;
      throw new PlcError(existing.io ? `${d.name} is already a plant I/O tag (${existing.address}). Use it directly without declaring it.` : `${d.name} is declared twice.`);
    }
    const sameAddr = addr ? this.byAddr.get(addr) : undefined;
    if (sameAddr) {
      if (sameAddr.type !== type) throw new PlcError(`${d.name} and ${sameAddr.name} share ${addr} but have different types.`);
      this.byName.set(key, sameAddr); // alias
      return sameAddr;
    }

    const slot: Slot = {
      name: d.name,
      type,
      elem: isFb ? undefined : (type as ElemType),
      isFb,
      value: isFb ? createFb(type) : coerce(type as ElemType, d.init ?? defaultValue(type as ElemType)),
      decl: { ...d, address: addr },
      address: addr,
      io,
    };
    this.byName.set(key, slot);
    if (addr) this.byAddr.set(addr, slot);
    this.order.push(slot);
    return slot;
  }

  /** Finds a variable by name or direct address. Unused direct addresses are created on first use, as in a real PLC. */
  resolve(ref: string): Slot | undefined {
    if (ref.startsWith('%')) {
      const addr = normAddress(ref);
      if (!addr) return undefined;
      const s = this.byAddr.get(addr);
      if (s) return s;
      return this.declare({ name: addr, type: addressType(parseAddress(addr)!), address: addr });
    }
    return this.byName.get(ref.toUpperCase());
  }

  has(ref: string) {
    return ref.startsWith('%') ? !!normAddress(ref) : this.byName.has(ref.toUpperCase());
  }

  get(ref: string): Value {
    const s = this.resolve(ref);
    if (!s) throw new PlcError(`Unknown variable ${ref}.`, undefined, undefined, 'runtime');
    if (s.isFb) throw new PlcError(`${ref} is a function block instance; read one of its outputs, e.g. ${ref}.Q.`, undefined, undefined, 'runtime');
    return s.value as Value;
  }

  set(ref: string, v: Value) {
    const s = this.resolve(ref);
    if (!s) throw new PlcError(`Unknown variable ${ref}.`, undefined, undefined, 'runtime');
    if (s.isFb) throw new PlcError(`Cannot assign to function block instance ${ref}.`, undefined, undefined, 'runtime');
    s.value = coerce(s.elem!, v);
  }

  fb(ref: string): FbInstance {
    const s = this.resolve(ref);
    if (!s || !s.isFb) throw new PlcError(`${ref} is not a function block instance.`, undefined, undefined, 'runtime');
    return s.value as FbInstance;
  }

  slots(): Slot[] {
    return this.order;
  }

  /** Power cycle. Retentive variables keep their value; everything else returns to its initial value. */
  restart(keepRetain = true) {
    for (const s of this.order) {
      if (keepRetain && s.decl.retain) continue;
      if (s.isFb) s.value = createFb(s.type);
      else s.value = coerce(s.elem!, s.decl.init ?? defaultValue(s.elem!));
    }
  }
}
