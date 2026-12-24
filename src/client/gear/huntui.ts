/** ปุ่มและหน้าจอของกลุ่ม hunt */
import type { App } from '../main';
import type { UiPart } from './ui';

export class HuntUi implements UiPart {
  constructor(private app: App) { void this.app; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
