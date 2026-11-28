/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（原发性生长激素缺乏症 PGHD · 小苗宝 PghdPal · 罕见病 R3 #64）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（pghd-main）。
 * `API_PREFIX` 必须为包名 slug（pghd-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'pghd-main'
export const PACKAGE_NAME = '@xyb-community/pghd-workbench'
export const API_PREFIX = 'pghd'
export const HOME_DIR = 'pghd'
export const DB_FILE = 'pghd_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7864
