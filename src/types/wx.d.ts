/**
 * 微信小程序全局对象类型声明
 */
declare const wx: {
  getImageInfo: (options: {
    src: string
    success?: (res: { width: number; height: number; path: string }) => void
    fail?: (err: any) => void
    complete?: () => void
  }) => void
  [key: string]: any
}

