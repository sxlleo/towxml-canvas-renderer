# 构建和发布指南

本文档介绍如何构建和发布 `towxml-canvas-renderer` 包。

## 前置要求

- Node.js >= 16
- pnpm >= 8

## 安装依赖

```bash
pnpm install
```

## 构建项目

### 基本构建

```bash
# 构建项目（编译 TypeScript 到 JavaScript）
pnpm run build
```

构建产物将输出到 `dist/` 目录，包括：
- `dist/index.js` - 主入口文件
- `dist/**/*.js` - 所有编译后的 JavaScript 文件（保持文件结构）
- `dist/**/*.d.ts` - 所有 TypeScript 类型定义文件

> **注意**：
> - 本项目使用 `tsc`（TypeScript 编译器）进行构建，保持文件结构
> - **为什么使用 tsc 而不是 tsup？** 微信小程序 npm 包需要保持文件结构，因为小程序在构建时会解析相对路径导入（如 `require('./MarkdownRenderer')`）。如果将所有代码打包成单个文件，小程序会找不到对应的模块文件
> - 构建基于 `index.ts` 入口文件，所有文件都会被编译但保持原有目录结构
> - 不包含 source map 和 declaration map（减小包体积）

### 监听模式构建

开发时可以使用监听模式，代码修改后自动重新构建：

```bash
pnpm run build:watch
```

### 清理构建产物

```bash
pnpm run clean
```

## 发布到 npm

### 1. 登录 npm

```bash
npm login
```

### 2. 更新版本号

遵循[语义化版本](https://semver.org/lang/zh-CN/)规范：

```bash
# 补丁版本（1.0.0 -> 1.0.1）- 修复 bug
pnpm version patch

# 次要版本（1.0.0 -> 1.1.0）- 新增功能
pnpm version minor

# 主要版本（1.0.0 -> 2.0.0）- 不兼容的 API 修改
pnpm version major
```

版本更新会自动：
- 更新 `package.json` 中的版本号
- 创建 Git commit
- 创建 Git tag

### 3. 检查发布内容

在发布前，建议先检查将要发布的文件：

```bash
# 查看将要发布的文件列表（pnpm pack 不支持 --dry-run，使用 npm 命令）
npm pack --dry-run

# 或者直接打包查看（会生成 .tgz 文件，检查后删除即可）
pnpm pack
# 检查生成的 towxml-canvas-renderer-*.tgz 文件内容
# 然后删除：rm towxml-canvas-renderer-*.tgz
```

### 4. 发布包

```bash
pnpm publish
```

发布前会自动执行 `prepublishOnly` 脚本进行构建，确保发布的是最新构建产物。

### 5. 发布到私有源

如果需要发布到私有 npm registry：

```bash
pnpm publish --registry=https://your-registry.com
```

## 开发说明

 - **源代码**：位于 `src/` 目录的 `.ts` 文件
- **构建产物**：位于 `dist/` 目录
- **修改代码后**：需要重新运行 `pnpm run build` 才能生效
- **发布前**：请确保所有测试通过，代码已通过 TypeScript 编译

## 构建配置

### 构建配置

构建配置位于 `tsconfig.json`，主要配置：
- **构建工具**：tsc（TypeScript 编译器）
- **输出格式**：CommonJS（兼容微信小程序）
- **目标**：ES2017
- **输出目录**：`dist/`
- **文件结构**：保持原有目录结构（微信小程序需要）
- **类型定义**：自动生成 `.d.ts` 文件
- **Source Map**：不生成（减小包体积）
- **Declaration Map**：不生成（减小包体积）

> **为什么保持文件结构？**
> 
> 微信小程序在构建 npm 包时，会根据类型定义文件中的相对路径（如 `export { MarkdownRenderer } from './MarkdownRenderer'`）来解析模块。如果所有代码被打包成单个文件，小程序会尝试查找 `./MarkdownRenderer.js` 文件但找不到，导致导入错误。

### 发布文件配置

`package.json` 中的 `files` 字段指定了发布时包含的文件：
- `dist/` - 构建产物目录
- `README.md` - 项目说明文档

其他文件（如源代码、配置文件等）会被 `.npmignore` 排除。

## 常见问题

### 构建失败 - TypeScript 错误

**解决方案**：
1. 检查 TypeScript 编译错误信息
2. 修复所有类型错误
3. 确保所有导入路径正确
4. 重新运行 `pnpm run build`

### 发布失败 - 包名已存在

**解决方案**：修改 `package.json` 中的 `name` 字段，使用唯一的包名

### 发布失败 - 权限不足

**解决方案**：
1. 确保已登录正确的 npm 账号：`npm login`
2. 检查是否有该包的发布权限
3. 如果是新包，确保包名未被占用

### 构建产物不完整

**解决方案**：
1. 清理旧的构建产物：`pnpm run clean`
2. 重新构建：`pnpm run build`
3. 检查 `dist/` 目录是否包含所有必要文件

## 相关文档

- [发布检查清单](./RELEASE.md) - 详细的发布前检查步骤
- [README.md](./README.md) - 项目使用说明

