/** ปุ่มและหน้าจอของกลุ่ม scout */
import type { App } from '../main';
import type { UiPart } from './ui';

export class ScoutUi implements UiPart {
  constructor(private app: App) { void this.app; }
  clear(): void { /* ยังไม่มีอะไรค้าง */ }
}
