// A three-phase motor driven by a contactor, with Start/Stop push buttons, a thermal overload relay
// and two pilot lamps. The PLC drives the contactor coil; the contactor's auxiliary contact reports back.
import { BasePlant, type PlantDef } from '../engine/plant.js';

const RATED_RPM = 1450;

export class MotorStarter extends BasePlant {
  state = {
    contactor: false,
    pull: 0, // ms the coil state has differed from the contacts
    speed: 0, // rpm
    current: 0, // A
    heat: 0, // overload relay heating, ms above trip current
    tripped: false,
    burnTimer: 0,
    burnt: false,
  };

  inputs() {
    const s = this.state;
    return {
      START: this.fault.startStuck ? true : this.panel('START'),
      STOP: this.fault.stopWireBreak ? false : this.panel('STOP'),
      OL: !s.tripped, // NC contact of the overload relay: TRUE while healthy
      AUX: s.contactor, // NO auxiliary contact on the contactor
    };
  }

  step(dt: number) {
    const s = this.state;
    const coil = !!this.out.MOTOR;
    const target = this.fault.contactorWelded && s.contactor ? true : coil;
    if (target !== s.contactor) {
      s.pull += dt;
      if (s.pull >= 30) {
        s.contactor = target;
        s.pull = 0;
      }
    } else s.pull = 0;

    const powered = s.contactor && !s.burnt;
    if (powered) {
      const top = this.fault.jam ? 280 : RATED_RPM;
      s.speed += ((top - s.speed) * dt) / 400;
      s.current = this.fault.jam ? 31 : 8 + 40 * Math.max(0, 1 - s.speed / RATED_RPM);
    } else {
      s.speed -= (s.speed * dt) / 1200;
      if (s.speed < 1) s.speed = 0;
      s.current = 0;
    }
    if (s.current > 20) s.heat += dt;
    else s.heat = Math.max(0, s.heat - dt * 0.5);
    if (s.heat > 2500) s.tripped = true;
    if (s.tripped && powered) {
      s.burnTimer += dt;
      if (s.burnTimer > 8000) s.burnt = true;
    }
  }

  operate(name: string, value: boolean | number) {
    if (name === 'OL_RESET') {
      if (value && this.state.heat < 1500) {
        this.state.tripped = false;
        this.state.burnTimer = 0;
      }
      return true;
    }
    return super.operate(name, value);
  }

  probe(name: string) {
    const s = this.state;
    switch (name) {
      case 'speed':
        return Math.round(s.speed);
      case 'running':
        return s.contactor && s.speed > 50;
      case 'contactor':
        return s.contactor;
      case 'current':
        return Math.round(s.current * 10) / 10;
      case 'tripped':
        return s.tripped;
      case 'burnt':
        return s.burnt;
    }
    return super.probe(name);
  }
}

export const motorStarter: PlantDef = {
  id: 'motorStarter',
  title: 'Motor starter',
  desc: 'A 4 kW pump motor switched by contactor K1, with Start and Stop push buttons, an overload relay and pilot lamps.',
  io: [
    { name: 'START', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Start push button S1 (NO)', control: 'push' },
    { name: 'STOP', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Stop push button S0, wired NC: TRUE while NOT pressed', control: 'push', nc: true },
    { name: 'OL', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Overload relay F2, NC contact: TRUE while healthy, FALSE when tripped', control: 'sensor' },
    { name: 'AUX', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'Contactor K1 auxiliary contact (NO): TRUE when K1 has pulled in', control: 'sensor' },
    { name: 'MOTOR', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Contactor K1 coil' },
    { name: 'LAMP_RUN', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Green pilot lamp H1: running' },
    { name: 'LAMP_FAULT', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Red pilot lamp H2: fault' },
  ],
  faults: [
    { id: 'stopWireBreak', label: 'Stop wire broken', desc: 'The wire from the Stop button to %IX0.1 is cut.' },
    { id: 'contactorWelded', label: 'Contactor welded', desc: 'K1’s main contacts have welded shut: once closed, they stay closed.' },
    { id: 'jam', label: 'Pump jammed', desc: 'Something blocks the pump: the motor draws three times its rated current.' },
    { id: 'startStuck', label: 'Start button stuck', desc: 'The Start button is stuck pressed.' },
  ],
  actions: { OL_RESET: 'press the reset button on the overload relay' },
  create: () => new MotorStarter(motorStarter),
};
