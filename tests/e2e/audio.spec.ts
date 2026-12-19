import { expect, test } from '@playwright/test';
import { updateambienthum, updatehumpan } from '../../lib/audio';

test('ambient audio recenters, releases muted output and starts again on demand', () => {
  const output: { closed: boolean; pan: number; oscillators: number }[] = [];
  const audio = { enabled: true, spatial: true, volume: 0.5, width: 1, depth: 0.5 };
  const node = { connect() {}, disconnect() {} };
  const param = { setValueAtTime() {}, setTargetAtTime() {} };
  class FakeAudioContext {
    record = { closed: false, pan: 0, oscillators: 0 };
    currentTime = 0;
    destination = {};
    state = 'running';
    constructor() { output.push(this.record); }
    createOscillator() {
      this.record.oscillators++;
      return { ...node, frequency: param, start() {}, stop() {} };
    }
    createGain() { return { ...node, gain: param }; }
    createStereoPanner() {
      return { ...node, pan: { setTargetAtTime: (value: number) => { this.record.pan = value; } } };
    }
    async close() { this.record.closed = true; }
  }

  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: FakeAudioContext } });
  try {
    updateambienthum({ ...audio, volume: 0 });
    expect(output).toHaveLength(0);
    updateambienthum(audio);
    updateambienthum(audio);
    expect(output[0].oscillators).toBe(1);
    updatehumpan(1);
    expect(output[0].pan).toBe(1);
    updateambienthum({ ...audio, spatial: false });
    expect(output[0].pan).toBe(0);
    updateambienthum({ ...audio, volume: 0 });
    expect(output[0].closed).toBe(true);
    updateambienthum({ ...audio, enabled: false });
    expect(output).toHaveLength(1);
    updateambienthum(audio);
    expect(output[1].oscillators).toBe(1);
    updateambienthum({ ...audio, enabled: false });
    expect(output[1].closed).toBe(true);
  } finally {
    updateambienthum({ ...audio, enabled: false });
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
