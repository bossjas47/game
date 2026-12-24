/** ปุ่มและหน้าจอของกลุ่ม wheels */
import type { App } from '../main';
import type { UiPart } from './ui';

export class WheelsUi implements UiPart {
  constructor(private app: App) { void this.app; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
