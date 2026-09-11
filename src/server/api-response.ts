import { NextResponse } from 'next/server';

export function masterDataError(error: unknown) {
  const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
  if (code === 'FORBIDDEN') return NextResponse.json({ error: { code, message: '본사 권한이 필요합니다.' } }, { status: 403 });
  if (code === 'NOT_FOUND') return NextResponse.json({ error: { code, message: '기준정보를 찾을 수 없습니다.' } }, { status: 404 });
  if (code === 'HISTORY_EXISTS') return NextResponse.json({ error: { code, message: '이력이 있는 기준정보는 삭제할 수 없습니다.' } }, { status: 409 });
  if ((error as { code?: string })?.code === '23505') return NextResponse.json({ error: { code: 'CONFLICT', message: '중복된 기준정보입니다.' } }, { status: 409 });
  return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: '입력값을 확인해 주세요.' } }, { status: 422 });
}
