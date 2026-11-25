/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（原发性生长激素缺乏症 MLD · 小苗宝 PghdPal · 罕见病 #49）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（mld-main）。
 * `API_PREFIX` 必须为包名 slug（pghd-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'mld-main'
export const PACKAGE_NAME = '@xyb-community/pghd-workbench'
export const API_PREFIX = 'pghd'
export const HOME_DIR = 'mld'
export const DB_FILE = 'mld_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7849
