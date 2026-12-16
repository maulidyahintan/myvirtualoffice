import { describe, expect, it } from 'vitest';
import { ownerRequestLines } from './researchRequest.ts';

describe('ownerRequestLines', () => {
  it('adds nothing without a request', () => {
    expect(ownerRequestLines()).toEqual([]);
    expect(ownerRequestLines('   ')).toEqual([]);
  });

  it('passes the request as a topic to research, not as a drawing rule', () => {
    const [request, instruction] = ownerRequestLines('kenapa kita tidak boleh menggambar makhluk hidup');
    expect(request).toContain('"kenapa kita tidak boleh menggambar makhluk hidup"');
    expect(instruction).toContain('TOPIK');
    expect(instruction).toContain('bukan sebagai aturan gambar');
  });

  it('asks for at least one idea about the topic itself', () => {
    expect(ownerRequestLines('wudhu hemat air')[1]).toContain('Minimal satu ide WAJIB membahas topik ini');
  });
});
