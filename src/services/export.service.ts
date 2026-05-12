import { invoke } from '@tauri-apps/api/core'

export const exportService = {
  async exportJson(): Promise<void> {
    await invoke('export_json')
  },

  async exportZip(): Promise<void> {
    await invoke('export_zip')
  },
}
