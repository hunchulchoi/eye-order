import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/verification/t17-regression.md', import.meta.url), 'utf8');

test('maps all internal acceptance cases to evidence without claiming unmeasured operating guarantees', () => {
  for (let number = 1; number <= 12; number += 1) assert.match(report, new RegExp(`TC${String(number).padStart(2, '0')}`));
  assert.match(report, /고객 승인\/운영 성능·보안 인증 아님/);
  assert.match(report, /현재 87개/);
  assert.match(report, /완전히 빈 로컬 볼륨/);
  assert.match(report, /부하, 지연시간, 브라우저 호환성, 접근성 감사, 침투 테스트, 백업 복구/);
});
