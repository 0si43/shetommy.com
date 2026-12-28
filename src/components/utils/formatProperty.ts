import type { DataSourceObjectResponse, PageObjectResponse, RichTextItemResponse } from '@notionhq/client'

type PropertyValue = PageObjectResponse['properties'][string]
type PropertyConfig = DataSourceObjectResponse['properties'][string]

/// データベースの1セルの中身。リンクや装飾を持つプロパティはリッチテキストのまま扱う
export type DatabaseCell = RichTextItemResponse[] | string

/// プロパティの値を表のセルに変換する。人物など、対応していない種類は空欄にする
export const formatProperty = (value: PropertyValue, config: PropertyConfig): DatabaseCell => {
  switch (value.type) {
    case 'title':
      return value.title
    case 'rich_text':
      return value.rich_text
    case 'number':
      return formatNumber(value.number, config)
    case 'select':
      return value.select?.name ?? ''
    case 'status':
      return value.status?.name ?? ''
    case 'multi_select':
      return value.multi_select.map((option) => option.name).join(', ')
    case 'date':
      return [value.date?.start, value.date?.end].filter(Boolean).join(' → ')
    case 'checkbox':
      return value.checkbox ? '✓' : ''
    case 'url':
      return value.url ?? ''
    default:
      return ''
  }
}

const formatNumber = (value: number | null, config: PropertyConfig) => {
  if (value === null) {
    return ''
  }
  const format = config.type === 'number' ? config.number.format : 'number'
  switch (format) {
    case 'percent':
      return value.toLocaleString('ja-JP', { style: 'percent', maximumFractionDigits: 2 })
    case 'number_with_commas':
      return value.toLocaleString('ja-JP')
    default:
      return String(value)
  }
}
