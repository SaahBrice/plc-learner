import { describe, expect, it } from 'vitest';
import { Runtime } from '../engine/runtime';
import { compileST, type GlobalTag } from '../engine/st/compile';
import { lex } from '../engine/st/lexer';
import { PlcError } from '../engine/types';

/** Compiles and runs n scans with no plant; returns the runtime for inspection. */
const asDecls = (g?: GlobalTag[]) => g?.map(({ name, type, address }) => ({ name, type, address }));
function run(src: string, scans = 1, globals?: GlobalTag[]) {
  const p = compileST(src, { globals });
  const rt = new Runtime(p, undefined, { globals: asDecls(globals) });
  for (let i = 0; i < scans; i++) rt.scan();
  if (rt.fault) throw rt.fault;
  return rt;
}

/** Returns the compile error (message and line). */
function compileErr(src: string, globals?: GlobalTag[]) {
  try {
    compileST(src, { globals });
  } catch (e) {
    if (e instanceof PlcError) return { msg: e.message, line: e.line };
    throw e;
  }
  throw new Error('expected a compile error');
}

const IO: GlobalTag[] = [
  { name: 'START', type: 'BOOL', address: '%IX0.0', dir: 'in' },
  { name: 'STOP', type: 'BOOL', address: '%IX0.1', dir: 'in' },
  { name: 'MOTOR', type: 'BOOL', address: '%QX0.0', dir: 'out' },
  { name: 'LEVEL_RAW', type: 'INT', address: '%IW0', dir: 'in' },
];

describe('lexer', () => {
  it('reads time literals, based numbers, addresses and comments', () => {
    const t = lex('x := T#1m30s + t#250MS; (* c *) y := 16#FF + 2#1010; // tail\n %ix0.3 1..5 2.5e1');
    const vals = t.filter((k) => ['time', 'int', 'real', 'addr'].includes(k.kind)).map((k) => k.value ?? k.up);
    expect(vals).toEqual([90000, 250, 255, 10, '%IX0.3', 1, 5, 25]);
  });
  it('reports an unclosed comment where it starts', () => {
    expect(() => lex('x := 1;\n(* oops')).toThrow(/never closed/);
  });
});

describe('ST execution', () => {
  it('runs arithmetic with IEC precedence and integer division', () => {
    const rt = run(`VAR a : INT; b : REAL; c : INT; d : BOOL; END_VAR
      a := 2 + 3 * 4 - 10 / 4;   (* 2 + 12 - 2 *)
      b := 10.0 / 4;
      c := 17 MOD 5;
      d := NOT (a > 10) OR a = 12 AND TRUE;`);
    expect(rt.mem.get('a')).toBe(12);
    expect(rt.mem.get('b')).toBe(2.5);
    expect(rt.mem.get('c')).toBe(2);
    expect(rt.mem.get('d')).toBe(true);
  });
  it('wraps INT on assignment like a real PLC', () => {
    const rt = run('VAR x : INT := 32767; END_VAR x := x + 1;');
    expect(rt.mem.get('x')).toBe(-32768);
  });
  it('handles IF/ELSIF/ELSE and CASE with ranges', () => {
    const rt = run(`VAR level : INT := 55; band : INT; step : INT := 7; out : INT; END_VAR
      IF level < 20 THEN band := 1;
      ELSIF level < 80 THEN band := 2;
      ELSE band := 3;
      END_IF;
      CASE step OF
        0: out := 100;
        1, 2: out := 200;
        5..9: out := 300;
      ELSE
        out := -1;
      END_CASE;`);
    expect(rt.mem.get('band')).toBe(2);
    expect(rt.mem.get('out')).toBe(300);
  });
  it('runs FOR, WHILE, REPEAT and EXIT', () => {
    const rt = run(`VAR i : INT; sum : DINT; n : INT; k : INT; END_VAR
      FOR i := 1 TO 10 DO sum := sum + i; END_FOR;
      WHILE n < 100 DO n := n + 7; IF n > 50 THEN EXIT; END_IF; END_WHILE;
      REPEAT k := k + 2; UNTIL k >= 5 END_REPEAT;`);
    expect(rt.mem.get('sum')).toBe(55);
    expect(rt.mem.get('n')).toBe(56);
    expect(rt.mem.get('k')).toBe(6);
  });
  it('accepts a full PROGRAM with case-insensitive names', () => {
    const rt = run(`PROGRAM Main
      VAR Count : INT; END_VAR
      count := COUNT + 1;
    END_PROGRAM`, 3);
    expect(rt.mem.get('Count')).toBe(3);
  });
  it('drives a TON through a call, with T#', () => {
    const p = compileST(`VAR T1 : TON; lamp : BOOL; go : BOOL; END_VAR
      T1(IN := go, PT := T#2s);
      lamp := T1.Q;`);
    const rt = new Runtime(p);
    rt.mem.set('go', true);
    rt.runFor(1990);
    expect(rt.mem.get('lamp')).toBe(false);
    rt.runFor(20);
    expect(rt.mem.get('lamp')).toBe(true);
    expect(rt.read('T1.ET')).toBe(2000);
  });
  it('supports output connections, field writes and TIME math', () => {
    const rt = run(`VAR C1 : CTU; done : BOOL; t : TIME; ms : DINT; END_VAR
      C1.PV := 1;
      C1(CU := TRUE, Q => done);
      t := T#1s * 3 - T#500ms;
      ms := TIME_TO_DINT(t);`);
    expect(rt.mem.get('done')).toBe(true);
    expect(rt.mem.get('ms')).toBe(2500);
  });
  it('scales a 4–20 mA raw value with conversions', () => {
    const p = compileST(
      `VAR level : REAL; END_VAR
       level := (INT_TO_REAL(LEVEL_RAW) - 5530.0) / (27648.0 - 5530.0) * 100.0;`,
      { globals: IO },
    );
    const rt = new Runtime(p, undefined, { globals: asDecls(IO) });
    rt.mem.set('LEVEL_RAW', 16589);
    rt.scan();
    expect(rt.mem.get('level') as number).toBeCloseTo(50, 1);
  });
  it('standard functions', () => {
    const rt = run(`VAR a : INT; b : REAL; c : INT; d : INT; END_VAR
      a := LIMIT(0, 150, 100);
      b := SQRT(16);
      c := MAX(3, 9, 4);
      d := SEL(TRUE, 1, 2) + REAL_TO_INT(2.6) + ABS(-4);`);
    expect([rt.mem.get('a'), rt.mem.get('b'), rt.mem.get('c'), rt.mem.get('d')]).toEqual([100, 4, 9, 9]);
  });
  it('uses plant tags and direct addresses together', () => {
    const p = compileST('MOTOR := (%IX0.0 OR MOTOR) AND STOP; %MX0.0 := MOTOR;', { globals: IO });
    const rt = new Runtime(p, undefined, { globals: asDecls(IO) });
    rt.mem.set('START', true);
    rt.mem.set('STOP', true);
    rt.scan();
    expect(rt.mem.get('%QX0.0')).toBe(true);
    expect(rt.mem.get('%MX0.0')).toBe(true);
  });
  it('keeps RETAIN variables over a power cycle', () => {
    const p = compileST('VAR RETAIN parts : INT; END_VAR VAR tmp : INT; END_VAR parts := parts + 1; tmp := tmp + 1;');
    const rt = new Runtime(p);
    rt.runFor(30);
    rt.powerCycle();
    expect(rt.mem.get('parts')).toBe(3);
    expect(rt.mem.get('tmp')).toBe(0);
  });
});

describe('ST compile errors', () => {
  it('missing semicolon points at the end of the line', () => {
    const e = compileErr('VAR a : INT; END_VAR\na := 1\na := 2;');
    expect(e.msg).toMatch(/Missing ";"/);
    expect(e.line).toBe(2);
  });
  it('= instead of :=', () => {
    expect(compileErr('VAR a : INT; END_VAR a = 1;').msg).toMatch(/Use := to assign/);
  });
  it('unknown variable with a suggestion', () => {
    expect(compileErr('MOTOR := STRAT;', IO).msg).toMatch(/Unknown variable STRAT\. Did you mean START\?/);
  });
  it('writing to an input', () => {
    expect(compileErr('START := TRUE;', IO).msg).toMatch(/START is an input/);
  });
  it('REAL into INT needs a conversion', () => {
    expect(compileErr('VAR a : INT; END_VAR a := 2.5;').msg).toMatch(/REAL_TO_INT/);
  });
  it('a number where a TIME is needed', () => {
    expect(compileErr('VAR T1 : TON; END_VAR T1(IN := TRUE, PT := 2000);').msg).toMatch(/needs a TIME such as T#2s/);
  });
  it('a number used as a condition', () => {
    expect(compileErr('VAR a : INT; END_VAR IF a THEN a := 1; END_IF;').msg).toMatch(/must be TRUE or FALSE/);
  });
  it('an unclosed IF', () => {
    const e = compileErr('VAR a : INT; END_VAR\nIF a > 1 THEN\n a := 1;');
    expect(e.msg).toMatch(/never closed: add END_IF/);
    expect(e.line).toBe(2);
  });
  it('a function block used like a function', () => {
    expect(compileErr('VAR T1 : TON; x : BOOL; END_VAR x := T1(IN := TRUE);').msg).toMatch(/function block call/);
  });
  it('re-declaring a plant tag', () => {
    expect(compileErr('VAR MOTOR : BOOL; END_VAR', IO).msg).toMatch(/already a plant I\/O tag/);
  });
  it('a misspelt type', () => {
    expect(compileErr('VAR a : BOOOL; END_VAR').msg).toMatch(/Did you mean BOOL/);
  });
});

describe('ST runtime faults', () => {
  it('division by zero stops the PLC with the line', () => {
    const rt = new Runtime(compileST('VAR a : INT; b : INT; END_VAR\na := 10 / b;'));
    rt.scan();
    expect(rt.fault?.message).toMatch(/Division by zero on line 2/);
    expect(rt.fault?.kind).toBe('runtime');
  });
  it('a loop that waits for an input trips the watchdog', () => {
    const rt = new Runtime(compileST('WHILE NOT START DO ; END_WHILE;', { globals: IO }), undefined, { globals: asDecls(IO) });
    rt.scan();
    expect(rt.fault?.message).toMatch(/Watchdog/);
  });
});
